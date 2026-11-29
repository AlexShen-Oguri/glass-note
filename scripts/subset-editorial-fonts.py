"""Build the offline editorial faces with FontTools.

Run with the extracted Adobe SC ZIP, or use --bodoni with the directory
containing the two upstream Bodoni Moda 2.005 variable TTFs and their OFL.
See THIRD_PARTY_NOTICES.md for the pinned Google Fonts source.
"""

import re
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace

from fontTools import subset
from fontTools.ttLib import TTFont, woff2
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
HAN = re.compile(r"[\u2e80-\u2fff\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef\U00020000-\U000323af]")
FAMILY = "Glass Notes Han Serif"
OUTPUT = ROOT / "public" / "fonts"


def compress_with_node(data, mode):
    js = """const z = require('node:zlib');
const data = require('node:fs').readFileSync(0);
process.stdout.write(z.brotliCompressSync(data, {params: {
  [z.constants.BROTLI_PARAM_MODE]: Number(process.argv[1])
}}));"""
    return subprocess.run(
        ["node", "-e", js, str(mode)], input=data, capture_output=True, check=True
    ).stdout


def prepare_woff2():
    if not woff2.haveBrotli:
        woff2.brotli = SimpleNamespace(compress=compress_with_node, MODE_FONT=2)
        woff2.haveBrotli = True


def build_bodoni(input_directory):
    if (input_directory / "OFL.txt").read_bytes() != (OUTPUT / "OFL-bodoni-moda.txt").read_bytes():
        raise ValueError("Review the upstream OFL and Reserved Font Name declaration before rebuilding.")
    for variant in ("", "-Italic"):
        with TTFont(input_directory / f"BodoniModa{variant}[opsz,wght].ttf", recalcTimestamp=False) as source:
            if source["name"].getDebugName(5) != "Version 2.005":
                raise ValueError("Expected Bodoni Moda 2.005")
            font = instantiateVariableFont(source, {"opsz": 11}, updateFontNames=True)
            assert [axis.axisTag for axis in font["fvar"].axes] == ["wght"]
            font.flavor = "woff2"
            font.save(OUTPUT / f"bodoni-moda{variant.lower()}.woff2")


def build(input_directory):

    characters = set("　，。！？、：；（）《》「」『』〔〕【】—…·")
    characters.update(chr(code) for code in range(0x20, 0x7F))
    characters.update(chr(code) for code in range(0x3041, 0x3100))
    characters.update(chr(code) for code in range(0xFF66, 0xFFA0))
    characters.update(" –—‘’“”•…‰′″·«»éèàñöçû")
    for path in (ROOT / "src").rglob("*"):
        if path.suffix in {".ts", ".tsx", ".json"} and ".test." not in path.name:
            characters.update(HAN.findall(path.read_text(encoding="utf-8")))

    output = OUTPUT
    output.mkdir(exist_ok=True, parents=True)
    (output / "OFL-source-han-serif.txt").write_bytes((input_directory / "LICENSE.txt").read_bytes())
    for weight in ("Regular", "Heavy"):
        path = input_directory / "OTF" / "SimplifiedChinese" / f"SourceHanSerifSC-{weight}.otf"
        font = TTFont(path, recalcTimestamp=False)
        options = subset.Options()
        options.layout_features = ["kern", "palt", "halt"]
        options.name_IDs = ["*"]
        options.name_languages = ["*"]
        subsetter = subset.Subsetter(options)
        subsetter.populate(text="".join(sorted(characters)))
        subsetter.subset(font)

        # Adobe reserves “Source”. Preserve attribution and rename the modified face.
        postscript = f"GlassNotesHanSerif-{weight}"
        names = font["name"]
        replacements = {1: FAMILY, 2: weight, 3: f"{postscript} 2.003", 4: f"{FAMILY} {weight}",
                        6: postscript, 16: FAMILY, 17: weight}
        names.names = [record for record in names.names if record.nameID not in
                       {18, 20, 21, 22, 25}]
        for record in names.names:
            if record.nameID in replacements:
                record.string = replacements[record.nameID].encode(record.getEncoding())
        cff = font["CFF "].cff
        cff.fontNames[0] = postscript
        cff[0].FamilyName = FAMILY
        cff[0].FullName = f"{FAMILY} {weight}"
        font.flavor = "woff2"
        target = output / f"glass-notes-han-serif-{weight.lower()}.woff2"
        font.save(target)
        print(f"{target.name}: {len(font.getBestCmap())} characters, {target.stat().st_size} bytes")


if __name__ == "__main__":
    prepare_woff2()
    if sys.argv[1] == "--bodoni":
        build_bodoni(Path(sys.argv[2]))
    else:
        build(Path(sys.argv[1]))
