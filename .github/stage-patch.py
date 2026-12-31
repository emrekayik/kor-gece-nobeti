import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
package = json.loads((root / "package.json").read_text())

data = (root / "KOR.html").read_bytes()
target = root / "dist-patch"
check = b'location.protocol.startsWith("http")'
assert data.count(check) == 1
data = data.replace(check, b"false")
for old in [
    "Sunucu için bun run online ile başlat.",
    "Çevrim içi özellikler için proje klasöründe bun run online çalıştır.",
]:
    data = data.replace(old.encode(), "Patch.gg sürümünde yalnızca tek oyunculu mod desteklenir.".encode())

target.mkdir(exist_ok=True)
(target / "index.html").write_bytes(data)
(target / "patch.json").write_text(
    json.dumps(
        {
            "project": "emrekayik/kor-gece-nobeti",
            "version": package["version"],
        },
        indent=2,
    ) + "\n",
)
