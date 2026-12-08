"""Build compact public WLC reading files from the local OSHB verse export."""
import json
from morphemes import segment
from pathlib import Path
from xml.etree import ElementTree as ET

DATA = Path(__file__).resolve().parents[2] / "data/hebrew"
READING = DATA / "reading"
NAMES = dict(line.split("|") for line in """Gen|Gênesis
Exod|Êxodo
Lev|Levítico
Num|Números
Deut|Deuteronômio
Josh|Josué
Judg|Juízes
Ruth|Rute
1Sam|1 Samuel
2Sam|2 Samuel
1Kgs|1 Reis
2Kgs|2 Reis
1Chr|1 Crônicas
2Chr|2 Crônicas
Ezra|Esdras
Neh|Neemias
Esth|Ester
Job|Jó
Ps|Salmos
Prov|Provérbios
Eccl|Eclesiastes
Song|Cântico dos Cânticos
Isa|Isaías
Jer|Jeremias
Lam|Lamentações
Ezek|Ezequiel
Dan|Daniel
Hos|Oseias
Joel|Joel
Amos|Amós
Obad|Obadias
Jonah|Jonas
Mic|Miqueias
Nah|Naum
Hab|Habacuque
Zeph|Sofonias
Hag|Ageu
Zech|Zacarias
Mal|Malaquias""".splitlines())


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def tokens(verse, ref):
    for node in verse:
        tag = node.tag.split("}")[-1]
        if tag == "w":
            text = "".join(node.itertext())
            codes = node.get("lemma", "").split("/")
            yield {"text": text.replace("/", ""), "codes": codes, "kind": node.get("type", "word"),
                   "parts": segment(text, node.attrib["morph"], codes, ref)}
        elif tag == "seg":
            yield {"text": node.text or "", "kind": node.get("type")}
        elif tag == "note":
            for reading in node.findall(".//{*}rdg[@type='x-qere']"):
                for token in tokens(reading, ref):
                    yield {**token, "kind": "qere"}


def build():
    index = []
    for book, name in NAMES.items():
        source = json.loads((READING / "source" / (book + ".json")).read_text(encoding="utf-8"))
        chapters = {}
        for item in source["verses"]:
            _, chapter, verse = item["ref"].split(".")
            chapters.setdefault(chapter, []).append({"number": verse, "tokens": list(tokens(ET.fromstring(item["osis"]), item["ref"]))})
        save(READING / "books" / (book + ".json"), chapters)
        index.append({"id": book, "name": name, "chapters": list(chapters)})
    save(READING / "books.json", index)


if __name__ == "__main__":
    build()
