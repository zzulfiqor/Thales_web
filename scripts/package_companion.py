"""Generate deterministic extension ZIP for the Vite static download."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
source = root / 'companion'
output = root / 'public' / 'thales-companion.zip'
with ZipFile(output, 'w', compression=ZIP_DEFLATED) as archive:
    for path in sorted(source.iterdir()):
        if path.is_file():
            info = ZipInfo(f'companion/{path.name}', date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            archive.writestr(info, path.read_bytes())
print(output)
