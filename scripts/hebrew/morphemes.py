"""Adapt OSHB segmentation and morphology to study entries.

Portuguese descriptions for Hebrew follow the topics in Gusso (2005), chs. 4–6,
11–12. Aramaic and the identification of individual forms follow OSHB.
"""
import re

# Each grammatical family has one learnable entry across spelling variants.
FIXED = {
    'M-b': ('בְּ', 'Preposição prefixada', 'em, com, por; pode indicar lugar, meio ou companhia.'),
    'M-k': ('כְּ', 'Preposição prefixada', 'como, conforme, cerca de; comparação ou aproximação.'),
    'M-l': ('לְ', 'Preposição prefixada', 'a, para, de; pode indicar destinatário, finalidade ou posse.'),
    'M-c': ('וְ', 'Conjunção prefixada', 'e, mas, então; a relação entre as orações orienta a tradução.'),
    'M-d': ('הַ', 'Artigo definido', 'o, a, os, as. Após certas preposições, o artigo pode estar fundido com elas.'),
    'M-i': ('הֲ', 'Partícula interrogativa', 'introduz pergunta direta; em português pode bastar a entonação interrogativa.'),
    'M-s': ('שֶׁ', 'Partícula relativa', 'que, quem, o qual; introduz uma oração relativa ou outra oração dependente.'),
    'M-ak': ('כְּ', 'Conjunção aramaica', 'quando, como; introduz uma oração temporal ou comparativa.'),
    'M-al': ('לְ', 'Conjunção aramaica', 'para que; pode introduzir uma oração de finalidade.'),
    'M-ao': ('לְ', 'Marcador de objeto aramaico', 'marca o objeto direto em certas construções; normalmente fica implícito na tradução.'),
    'M-ad': ('־ָא', 'Sufixo aramaico', 'marca o estado determinado, também chamado enfático; a definitude depende do contexto.'),
    'M-Sd': ('־ָה', 'Sufixo direcional', 'para, em direção a; marca o destino de um movimento.'),
    'M-Sh': ('־ה', 'Sufixo paragógico', 'he paragógico, extensão formal com funções que dependem da construção.'),
    'M-Sn': ('־ן', 'Sufixo paragógico', 'nun paragógico, terminação adicional em certas formas; seu valor depende da construção.'),
}

# One citation form per feature set. Attested alternants belong in the forms index.
PRONOUNS = {
    '1cs': ('־ִי', 'de mim, meu/minha; me'),
    '1ms': ('־ִי', 'de mim, meu/minha; me'),
    '1cp': ('־נוּ', 'de nós, nosso/nossa; nos'),
    '2ms': ('־ךָ', 'de ti, teu/tua; te, a ti'),
    '2fs': ('־ךְ', 'de ti, teu/tua; te, a ti'),
    '2cs': ('־ך', 'de ti, teu/tua; te, a ti'),
    '2mp': ('־כֶם', 'de vocês, vosso/vossa; vos'),
    '2fp': ('־כֶן', 'de vocês, vosso/vossa; vos'),
    '2cp': ('־כֶם', 'de vocês, vosso/vossa; vos'),
    '3ms': ('־וֹ', 'dele; o, a ele'),
    '3fs': ('־ָהּ', 'dela; a, a ela'),
    '3cs': ('־ו', 'dele ou dela; a ele ou a ela'),
    '3mp': ('־הֶם', 'deles; os, a eles'),
    '3fp': ('־הֶן', 'delas; as, a elas'),
}
PERSON = {'1': '1ª', '2': '2ª', '3': '3ª'}
GENDER = {'c': 'comum', 'm': 'masculino', 'f': 'feminino'}
NUMBER = {'s': 'singular', 'p': 'plural'}


def entry(key, lemma, pos, meaning):
    return dict(id=key, lemma=lemma, pos=pos, pt=meaning)


def affixes():
    rows = {key: entry(key, *data) for key, data in FIXED.items()}
    for features, (lemma, meaning) in PRONOUNS.items():
        person, gender, number = features
        label = f'{PERSON[person]} pessoa do {NUMBER[number]}, {GENDER[gender]}'
        rows['M-Sp'+features] = entry('M-Sp'+features, lemma, 'Sufixo pronominal', f'{label}: {meaning}.')
    return rows


def strong_id(code):
    match = re.fullmatch(r'(\d+)(?:\s*[a-z])?\+?', code)
    return 'H'+str(int(match[1])) if match else ''


def grammar_id(code, morph, lang):
    if code == 'm':
        return 'H4481' if lang == 'A' else 'H4480'
    if lang == 'A' and (code, morph) in {('k', 'C'), ('l', 'C'), ('l', 'To')}:
        return 'M-'+'a'+('o' if morph == 'To' else code)
    return 'M-'+code


# Resolve specific OSHB rows with missing, displaced or incompatible lemma codes.
CORRECTIONS = {
    ('1Chr.9.4', 'HNcmpc/R', ('1144',)): ['1121', '4480'],
    ('Dan.4.22', 'AR/To', ('l',)): ['l'],
    ('Ezra.4.9', 'ATr/Ta', ('1768',)): ['1768', '1932'],
    ('Judg.13.14', 'HVpp1cs/Pp3fs', ('6680',)): ['6680'],
    ('2Chr.25.17', 'HVqv2ms', ('l',)): ['1980'],
    ('Eccl.4.10', 'HC/Tj/R/Sp3ms', ('c', 'l', '337')): ['c', '337', 'l'],
    ('Amos.6.14', 'HR/Np', ('m', 'l', '935')): ['m', '935'],
}


def segment(text, morph, codes, ref):
    """Return parts with surface, morphology, study ID, role, and optional OSHB lemma code."""
    lang, forms = morph[0], morph[1:].split('/')
    surfaces = text.split('/')
    assert len(surfaces) == len(forms), (ref, text, morph)
    key = ref, morph, tuple(codes)
    remaining = iter(CORRECTIONS.get(key, codes))
    parts = []
    for index, (surface, form) in enumerate(zip(surfaces, forms)):
        if key[0] == 'Dan.4.22' and key in CORRECTIONS and index == 1:
            form = 'Sp2ms'
        if key[0] == 'Judg.13.14' and key in CORRECTIONS and index == 1:
            form = 'Sp3fs'
        aug = None
        if form.startswith('S'):
            identifier = 'M-'+form
            role = 'suffix'
        elif lang == 'A' and index and form == 'Td':
            identifier = 'M-ad'
            role = 'suffix'
        else:
            code = next(remaining).strip()
            identifier = strong_id(code) if code[0].isdigit() else grammar_id(code, form, lang)
            role = 'base' if code[0].isdigit() else 'prefix'
            if role == 'base':
                aug = code
        part = [surface, lang+form, identifier, role]
        if aug:
            part.append(aug)
        parts.append(part)
        if form == 'Rd':
            parts.append(['', lang+'Td', 'M-d', 'fused'])
    # Remaining Strong references on pronominal forms often retain the ketiv
    # or an independent form. Keep them in the original codes for provenance.
    extras = list(remaining)
    assert all(strong_id(c) for c in extras), (ref, morph, codes)

    return parts
