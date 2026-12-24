"""Create and verify a reproducible offline package. Keep source and reference materials separate."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
import hashlib,tempfile,subprocess,sys,json,os
root=Path(__file__).resolve().parents[1]
output=root/'Last-Citadel-1.0.3.zip'
art=root/'pixel_chars/Ho-Phong/motion'
data=json.loads((art/'motion.json').read_text(encoding='utf-8'))
files={'Last-Citadel.html':root/'Last-Citadel.html','README.md':root/'game/README.md',
       'CHANGELOG.md':root/'CHANGELOG.md','REVIEW-1.0.3.md':root/'game/REVIEW-1.0.3.md',
       'NB3-LICENSE.txt':root/'.agents/skills/nb3-pixel-character-craft/LICENSE',
       'motion/motion.json':art/'motion.json',
       'enemy-sprites.png':root/'pixel_chars/Ha-Luu/enemy-sprites.png'}
for name in data['actors']:files['motion/'+name+'.png']=art/(name+'.png')
# Fixed metadata and entry order make the ZIP byte-identical across rebuilds.
fixed_time=(2026,12,24,0,0,0)
def write_entry(archive,arc,path):
    info=ZipInfo(arc,fixed_time)
    info.compress_type=ZIP_DEFLATED
    info.create_system=3
    info.external_attr=0o100644<<16
    archive.writestr(info,path.read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=7)
with tempfile.TemporaryDirectory(dir=root) as folder:
    temp=Path(folder)
    package=temp/output.name
    with ZipFile(package,'w',compression=ZIP_DEFLATED,compresslevel=7) as z:
        for arc,path in files.items():write_entry(z,arc,path)
    with ZipFile(package) as z:
        assert z.testzip() is None and set(z.namelist())==set(files)
        for arc,path in files.items():assert z.read(arc)==path.read_bytes()
        z.extractall(temp/'unpacked')
    for check, flags in [('verify.py',['--play']),('verify_campaign.py',[])]:
        subprocess.run([sys.executable,'-B','-X','utf8',str(root/'game'/check),
                        '--file',str(temp/'unpacked/Last-Citadel.html'),*flags],check=True)
    os.replace(package,output)
assert not temp.exists()
checksum=hashlib.sha256(output.read_bytes()).hexdigest()
output.with_suffix('.zip.sha256').write_text(checksum+'  '+output.name+'\n',encoding='ascii')
print('Verified',output.name,checksum,'temp removed')
