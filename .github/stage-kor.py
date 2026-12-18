from pathlib import Path
import sys
data = Path(sys.argv[1]).read_bytes()
target = Path(sys.argv[2])
check = b'location.protocol.startsWith("http")'
assert data.count(check)==1
data = data.replace(check,b'false')
for old in ["Sunucu için bun run online ile başlat.","Çevrim içi özellikler için proje klasöründe bun run online çalıştır."]:
    data=data.replace(old.encode(),"GitHub Pages sürümünde yalnızca tek oyunculu mod desteklenir.".encode())
target.mkdir(exist_ok=True)
(target/'index.html').write_bytes(data)
