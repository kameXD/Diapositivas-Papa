"""Check the native contents and packaging of the editable presentation."""
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
content = json.loads((root / 'src' / 'contenido.json').read_text())
namespaces = {
    'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
    'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
}

with ZipFile(root / 'Presentacion_Etica.pptx') as ppt:
    assert ppt.testzip() is None
    files = ppt.namelist()
    assert sum(bool(re.fullmatch(r'ppt/slides/slide\d+\.xml', f)) for f in files) == 24
    assert sum(bool(re.fullmatch(r'ppt/notesSlides/notesSlide\d+\.xml', f)) for f in files) == 24
    for data in content:
        number = data['n']
        slide = ET.fromstring(ppt.read(f'ppt/slides/slide{number}.xml'))
        slide_text = [node.text or '' for node in slide.findall('.//a:t', namespaces)]
        notes = ET.fromstring(ppt.read(f'ppt/notesSlides/notesSlide{number}.xml'))
        notes_text = ' '.join(node.text or '' for node in notes.findall('.//a:t', namespaces))
        assert data['speaker'] in slide_text and data['speaker'] in notes_text, number
        assert data['time'] in notes_text, number
        if number in (14, 21):
            assert slide.find('.//a:tbl', namespaces) is not None, number
        if number in (1, 2, 10, 12, 16, 17, 18):
            assert slide.find('.//p:pic', namespaces) is not None, number
        if number == 18:
            assert {'L 10 millones.', '18 %.', '150.', '5 años.'}.issubset(slide_text)
    print('PowerPoint: 24 láminas, 24 notas, imágenes incorporadas y tablas nativas verificadas.')
