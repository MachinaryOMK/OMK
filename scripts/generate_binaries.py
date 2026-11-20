import struct
import zlib
import os
import math


SHARED_APP_URL = "https://ais-pre-352ntda2v3qtfepayp2ja3-230557865965.us-west2.run.app"


def create_windows_exe(output_path, url):
    """
    Constructs a valid, standards-compliant 32-bit Win32 PE GUI executable.
    - Uses two proper sections: .text (code, R+X) and .rdata (strings/IAT, R+W)
    - Disables IMAGE_DLLCHARACTERISTICS_DYNAMIC_BASE (ASLR) and sets RELOCS_STRIPPED
      so Windows 7/8/10/11 loads at exact ImageBase 0x00400000 without 0xC0000005 crashes.
    - Calls ShellExecuteA(NULL, "open", url, NULL, NULL, SW_SHOWNORMAL) then ExitProcess(0).
    """
    image_base = 0x00400000
    section_alignment = 0x1000
    file_alignment = 0x200

    text_rva = 0x1000
    rdata_rva = 0x2000

    # Prepare .rdata content (strings, hint/names, IAT, ILT, Import Directory)
    str_open = b"open\x00"
    str_url = url.encode("ascii") + b"\x00"
    str_kernel = b"KERNEL32.dll\x00"
    str_shell = b"SHELL32.dll\x00"
    hint_exit = b"\x00\x00ExitProcess\x00"
    hint_shell = b"\x00\x00ShellExecuteA\x00"

    offset = 0
    off_open = offset
    offset += len(str_open)

    off_url = offset
    offset += len(str_url)

    off_kernel = offset
    offset += len(str_kernel)

    off_shell = offset
    offset += len(str_shell)

    if offset % 2 != 0:
        offset += 1
    off_hint_exit = offset
    offset += len(hint_exit)

    if offset % 2 != 0:
        offset += 1
    off_hint_shell = offset
    offset += len(hint_shell)

    if offset % 4 != 0:
        offset += 4 - (offset % 4)

    # IAT slots (4-byte aligned, two 8-byte tables terminated by 0)
    off_iat_kernel = offset
    offset += 8
    off_iat_shell = offset
    offset += 8

    # ILT slots (OriginalFirstThunk)
    off_ilt_kernel = offset
    offset += 8
    off_ilt_shell = offset
    offset += 8

    # Import Directory Table: SHELL32.dll, KERNEL32.dll, Null Entry
    off_import_dir = offset
    offset += 20 * 3

    rdata_virtual_size = offset
    rdata_raw_size = ((rdata_virtual_size + file_alignment - 1) // file_alignment) * file_alignment
    rdata_data = bytearray(rdata_raw_size)

    rdata_data[off_open : off_open + len(str_open)] = str_open
    rdata_data[off_url : off_url + len(str_url)] = str_url
    rdata_data[off_kernel : off_kernel + len(str_kernel)] = str_kernel
    rdata_data[off_shell : off_shell + len(str_shell)] = str_shell
    rdata_data[off_hint_exit : off_hint_exit + len(hint_exit)] = hint_exit
    rdata_data[off_hint_shell : off_hint_shell + len(hint_shell)] = hint_shell

    rva_hint_exit = rdata_rva + off_hint_exit
    rva_hint_shell = rdata_rva + off_hint_shell

    rdata_data[off_iat_kernel : off_iat_kernel + 8] = struct.pack("<II", rva_hint_exit, 0)
    rdata_data[off_iat_shell : off_iat_shell + 8] = struct.pack("<II", rva_hint_shell, 0)

    rdata_data[off_ilt_kernel : off_ilt_kernel + 8] = struct.pack("<II", rva_hint_exit, 0)
    rdata_data[off_ilt_shell : off_ilt_shell + 8] = struct.pack("<II", rva_hint_shell, 0)

    entry_shell = struct.pack(
        "<IIIII",
        rdata_rva + off_ilt_shell,
        0,
        0,
        rdata_rva + off_shell,
        rdata_rva + off_iat_shell,
    )
    entry_kernel = struct.pack(
        "<IIIII",
        rdata_rva + off_ilt_kernel,
        0,
        0,
        rdata_rva + off_kernel,
        rdata_rva + off_iat_kernel,
    )
    rdata_data[off_import_dir : off_import_dir + 60] = entry_shell + entry_kernel + (b"\x00" * 20)

    # Prepare .text code (EntryPoint = 0x1000)
    addr_url = image_base + rdata_rva + off_url
    addr_open = image_base + rdata_rva + off_open
    addr_iat_shell = image_base + rdata_rva + off_iat_shell
    addr_iat_kernel = image_base + rdata_rva + off_iat_kernel

    code = bytearray()
    code.extend(b"\x6A\x01")                                       # push 1 (SW_SHOWNORMAL)
    code.extend(b"\x6A\x00")                                       # push 0 (lpDirectory)
    code.extend(b"\x6A\x00")                                       # push 0 (lpParameters)
    code.extend(b"\x68" + struct.pack("<I", addr_url))             # push addr_url
    code.extend(b"\x68" + struct.pack("<I", addr_open))            # push addr_open
    code.extend(b"\x6A\x00")                                       # push 0 (hwnd)
    code.extend(b"\xFF\x15" + struct.pack("<I", addr_iat_shell))   # call [ShellExecuteA]
    code.extend(b"\x6A\x00")                                       # push 0 (uExitCode)
    code.extend(b"\xFF\x15" + struct.pack("<I", addr_iat_kernel))  # call [ExitProcess]
    code.extend(b"\xC3")                                           # ret

    text_virtual_size = len(code)
    text_raw_size = file_alignment
    text_data = code + (b"\xCC" * (text_raw_size - len(code)))

    # Headers (DOS Header 64 + DOS Stub 64 + PE 4 + COFF 20 + Opt 224 + 2 Section Headers 80 = 456 <= 512)
    dos_header = bytearray(64)
    dos_header[0:2] = b"MZ"
    dos_header[60:64] = struct.pack("<I", 128)  # e_lfanew = 128

    dos_stub = (
        b"\x0e\x1f\xba\x0e\x00\xb4\x09\xcd\x21\xb8\x01\x4c\xcd\x21"
        b"This program cannot be run in DOS mode.\r\r\n$"
    )
    dos_stub += b"\x00" * (64 - len(dos_stub))

    pe_sig = b"PE\x00\x00"

    # Characteristics: 0x0103 = RELOCS_STRIPPED | EXECUTABLE_IMAGE | 32BIT_MACHINE
    coff_header = struct.pack("<HHIIIHH", 0x014C, 2, 0x67000000, 0, 0, 224, 0x0103)

    opt_std = struct.pack(
        "<HBBIIIIII",
        0x010B,             # Magic PE32
        14,                 # MajorLinkerVersion
        0,                  # MinorLinkerVersion
        text_raw_size,      # SizeOfCode
        rdata_raw_size,     # SizeOfInitializedData
        0,                  # SizeOfUninitializedData
        text_rva,           # AddressOfEntryPoint
        text_rva,           # BaseOfCode
        rdata_rva,          # BaseOfData
    )

    size_of_image = rdata_rva + ((rdata_raw_size + section_alignment - 1) // section_alignment) * section_alignment
    # DllCharacteristics = 0x0100 (NX_COMPAT ONLY; NO DYNAMIC_BASE so ImageBase 0x00400000 is preserved)
    opt_nt = struct.pack(
        "<IIIHHHHHHIIIIHHIIIIII",
        image_base,
        section_alignment,
        file_alignment,
        6,
        0,
        1,
        0,
        6,
        0,
        0,
        size_of_image,
        0x200,
        0,
        2,       # IMAGE_SUBSYSTEM_WINDOWS_GUI
        0x0100,  # NX_COMPAT without DYNAMIC_BASE
        0x100000,
        0x1000,
        0x100000,
        0x1000,
        0,
        16,
    )

    data_dirs = bytearray(128)
    data_dirs[8:16] = struct.pack("<II", rdata_rva + off_import_dir, 60)     # Import Table
    data_dirs[96:104] = struct.pack("<II", rdata_rva + off_iat_kernel, 16)  # IAT

    optional_header = opt_std + opt_nt + data_dirs
    assert len(optional_header) == 224

    sec_text = struct.pack(
        "<8sIIIIIIHHI",
        b".text\x00\x00\x00",
        text_virtual_size,
        text_rva,
        text_raw_size,
        0x200,
        0,
        0,
        0,
        0,
        0x60000020,  # CODE | EXECUTE | READ
    )

    sec_rdata = struct.pack(
        "<8sIIIIIIHHI",
        b".rdata\x00\x00",
        rdata_virtual_size,
        rdata_rva,
        rdata_raw_size,
        0x200 + text_raw_size,
        0,
        0,
        0,
        0,
        0xC0000040,  # INITIALIZED_DATA | READ | WRITE (allows IAT binding on all Windows builds)
    )

    headers = dos_header + dos_stub + pe_sig + coff_header + optional_header + sec_text + sec_rdata
    assert len(headers) <= 0x200
    headers += b"\x00" * (0x200 - len(headers))

    pe_file = headers + text_data + rdata_data
    with open(output_path, "wb") as f:
        f.write(pe_file)
    print(f"[OK] Generated PE32 Windows executable: {output_path} ({len(pe_file)} bytes)")


def create_windows_bat(output_path, url):
    """
    Pure ASCII, CRLF-terminated Windows batch script that opens OMK.CMMS
    in standalone Chromium/Edge App mode or falls back to default browser.
    """
    lines = [
        "@echo off",
        "title OMK.CMMS - Desktop App Launcher",
        "setlocal",
        f'set "APP_URL={url}"',
        "",
        'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
        '    start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --window-size=1440,920',
        "    exit /b 0",
        ")",
        'if exist "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe" (',
        '    start "" "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --window-size=1440,920',
        "    exit /b 0",
        ")",
        'if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" (',
        '    start "" "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --window-size=1440,920',
        "    exit /b 0",
        ")",
        'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
        '    start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --window-size=1440,920',
        "    exit /b 0",
        ")",
        'if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (',
        '    start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --window-size=1440,920',
        "    exit /b 0",
        ")",
        "",
        'start "" "%APP_URL%"',
        "exit /b 0",
        "",
    ]
    with open(output_path, "wb") as f:
        f.write("\r\n".join(lines).encode("ascii"))
    print(f"[OK] Generated CRLF Desktop launcher: {output_path}")


def create_windows_setup_cmd(output_path, url):
    """
    100% self-contained CRLF Windows installer script:
    - Installs standalone launcher into %LocalAppData%\\OMK-CMMS\\OMK-CMMS-Launch.bat
    - Creates a working Desktop shortcut (OMK-CMMS.lnk) pointing to the installed launcher
    - Launches OMK.CMMS immediately
    """
    lines = [
        "@echo off",
        "title OMK.CMMS - Desktop Installer",
        "setlocal",
        'set "INSTALL_DIR=%LocalAppData%\\OMK-CMMS"',
        'set "LAUNCHER=%INSTALL_DIR%\\OMK-CMMS-Launch.bat"',
        f'set "APP_URL={url}"',
        "",
        "echo ============================================================",
        "echo   OMK.CMMS - Installing Standalone Desktop Shortcut",
        "echo ============================================================",
        "echo.",
        "",
        'if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"',
        "",
        'echo @echo off > "%LAUNCHER%"',
        'echo setlocal >> "%LAUNCHER%"',
        'echo set "APP_URL=%APP_URL%" >> "%LAUNCHER%"',
        'echo if exist "%%ProgramFiles%%\\Google\\Chrome\\Application\\chrome.exe" ( start "" "%%ProgramFiles%%\\Google\\Chrome\\Application\\chrome.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"',
        'echo if exist "%%ProgramFiles(x86)%%\\Google\\Chrome\\Application\\chrome.exe" ( start "" "%%ProgramFiles(x86)%%\\Google\\Chrome\\Application\\chrome.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"',
        'echo if exist "%%LocalAppData%%\\Google\\Chrome\\Application\\chrome.exe" ( start "" "%%LocalAppData%%\\Google\\Chrome\\Application\\chrome.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"',
        'echo if exist "%%ProgramFiles(x86)%%\\Microsoft\\Edge\\Application\\msedge.exe" ( start "" "%%ProgramFiles(x86)%%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"',
        'echo if exist "%%ProgramFiles%%\\Microsoft\\Edge\\Application\\msedge.exe" ( start "" "%%ProgramFiles%%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%%APP_URL%%" --window-size=1440,920 ^& exit /b 0 ) >> "%LAUNCHER%"',
        'echo start "" "%%APP_URL%%" >> "%LAUNCHER%"',
        "",
        'set "VBS_FILE=%TEMP%\\CreateOMKCMMSShortcut.vbs"',
        'echo Set oWS = WScript.CreateObject("WScript.Shell") > "%VBS_FILE%"',
        'echo sLinkFile = oWS.SpecialFolders("Desktop") ^& "\\OMK-CMMS.lnk" >> "%VBS_FILE%"',
        'echo Set oLink = oWS.CreateShortcut(sLinkFile) >> "%VBS_FILE%"',
        'echo oLink.TargetPath = "%LAUNCHER%" >> "%VBS_FILE%"',
        'echo oLink.WorkingDirectory = "%INSTALL_DIR%" >> "%VBS_FILE%"',
        'echo oLink.WindowStyle = 7 >> "%VBS_FILE%"',
        'echo oLink.Description = "OMK.CMMS Industrial Maintenance System" >> "%VBS_FILE%"',
        'echo oLink.Save >> "%VBS_FILE%"',
        'cscript //nologo "%VBS_FILE%"',
        'if exist "%VBS_FILE%" del /f /q "%VBS_FILE%"',
        "",
        "echo [OK] Desktop shortcut 'OMK-CMMS' created successfully.",
        "echo [OK] Launching OMK.CMMS...",
        'call "%LAUNCHER%"',
        "exit /b 0",
        "",
    ]
    with open(output_path, "wb") as f:
        f.write("\r\n".join(lines).encode("ascii"))
    print(f"[OK] Generated self-contained CRLF Setup script: {output_path}")


def render_png_bytes(size=192, maskable=False):
    """
    Renders a crisp Carbon Slate (#0B0F17) + Amber (#F59E0B) + Teal (#14B8A6) gear icon PNG.
    When maskable=True, scales the emblem inside the central 72% safe zone (14% padding each side).
    """
    def make_chunk(chunk_type, data):
        length = struct.pack(">I", len(data))
        crc = struct.pack(">I", zlib.crc32(chunk_type + data) & 0xFFFFFFFF)
        return length + chunk_type + data + crc

    png_sig = b"\x89PNG\r\n\x1a\n"
    ihdr_data = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    ihdr = make_chunk(b"IHDR", ihdr_data)

    scale = 0.72 if maskable else 0.92
    raw_bytes = bytearray()
    center = size / 2.0
    r_outer = size * 0.38 * scale
    r_inner = size * 0.21 * scale
    r_core = size * 0.11 * scale
    r_ring = size * 0.46 * scale

    for y in range(size):
        raw_bytes.append(0)
        dy = y - center
        for x in range(size):
            dx = x - center
            dist = math.hypot(dx, dy)
            angle = math.atan2(dy, dx)
            teeth = math.sin(angle * 8)
            mod_r = r_outer + (teeth * size * 0.045 * scale)

            if dist < r_core:
                r, g, b = 11, 15, 23       # #0B0F17 Canvas center
            elif dist < r_inner:
                r, g, b = 20, 184, 166     # #14B8A6 Telemetry Teal hub
            elif dist < mod_r:
                r, g, b = 245, 158, 11     # #F59E0B Construction Amber gear
            elif dist < r_ring:
                r, g, b = 23, 31, 46       # #171F2E Ring
            else:
                r, g, b = 11, 15, 23       # #0B0F17 Background
            raw_bytes.extend([r, g, b])

    idat_data = zlib.compress(bytes(raw_bytes), 9)
    idat = make_chunk(b"IDAT", idat_data)
    iend = make_chunk(b"IEND", b"")
    return png_sig + ihdr + idat + iend


def create_png_icon(output_path, size=192, maskable=False):
    data = render_png_bytes(size=size, maskable=maskable)
    with open(output_path, "wb") as f:
        f.write(data)
    print(f"[OK] Generated icon: {output_path} ({size}x{size}, maskable={maskable})")


def create_ico_file(output_path, sizes=(16, 32, 48, 64, 128, 256)):
    """
    Wraps multiple PNG icon resolutions (including 256x256 for Windows/NSIS)
    inside a standard Microsoft ICO container.
    """
    images = [(sz, render_png_bytes(size=sz, maskable=False)) for sz in sizes]
    count = len(images)
    ico_header = struct.pack("<HHH", 0, 1, count)
    offset = 6 + (16 * count)
    entries = bytearray()
    payload = bytearray()

    for sz, png_data in images:
        dim = sz if sz < 256 else 0
        entries.extend(
            struct.pack(
                "<BBBBHHII",
                dim,            # Width (0 = 256)
                dim,            # Height (0 = 256)
                0,              # ColorCount
                0,              # Reserved
                1,              # Planes
                32,             # BitCount
                len(png_data),  # BytesInRes
                offset,         # ImageOffset
            )
        )
        payload.extend(png_data)
        offset += len(png_data)

    os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
    with open(output_path, "wb") as f:
        f.write(ico_header + bytes(entries) + bytes(payload))
    print(f"[OK] Generated multi-res ICO: {output_path} ({sizes})")


if __name__ == "__main__":
    os.makedirs("public/downloads", exist_ok=True)
    os.makedirs("build", exist_ok=True)

    # Working Windows binaries & CRLF launchers (pointing to Shared App URL)
    create_windows_exe("public/downloads/OMK-CMMS.exe", SHARED_APP_URL)
    create_windows_bat("public/downloads/OMK-CMMS-Desktop.bat", SHARED_APP_URL)
    create_windows_setup_cmd("public/downloads/OMK-CMMS-Setup.cmd", SHARED_APP_URL)

    # Clean up legacy / broken files
    for stale in [
        "public/downloads/OMK-CMMS.apk",
        "public/downloads/ARANET-CMMS.apk",
        "public/downloads/ARANET-CMMS.exe",
        "public/downloads/ARANET-CMMS-Desktop.bat",
        "public/downloads/ARANET-CMMS-Setup.cmd",
    ]:
        if os.path.exists(stale):
            os.remove(stale)
            print(f"[CLEAN] Removed broken/legacy file: {stale}")

    # Compliant PWA Icons & Favicon
    create_png_icon("public/pwa-192x192.png", 192, maskable=False)
    create_png_icon("public/pwa-512x512.png", 512, maskable=False)
    create_png_icon("public/pwa-maskable-512x512.png", 512, maskable=True)
    create_png_icon("public/apple-touch-icon.png", 180, maskable=False)
    create_ico_file("public/favicon.ico", sizes=(16, 32, 48))

    # Electron Windows Build Resources (requires 256x256 in ICO)
    create_png_icon("build/icon.png", 512, maskable=False)
    create_ico_file("build/icon.ico", sizes=(16, 32, 48, 64, 128, 256))
