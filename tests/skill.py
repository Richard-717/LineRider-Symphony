"""Run from any directory with Python 3.9+ and Node.js 18.3+."""
import json
from pathlib import Path
import subprocess
import tempfile
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'linerider-symphony'


def check(out):
    # Exercise the download in isolation. A developer's local engine must not
    # turn an untested edit into what appears to be a recorded performance.
    with ZipFile(ROOT / 'docs/linerider-symphony.zip') as archive:
        files = {
            f.relative_to(SKILL.parent).as_posix(): f
            for f in SKILL.rglob('*')
            if f.is_file() and f.name not in {'engine.local', 'site-main.js', '.DS_Store'}
            and '__pycache__' not in f.parts
        }
        assert sorted(archive.namelist()) == sorted(files), 'Check ZIP file list'
        for name, src in files.items():
            assert archive.read(name) == src.read_bytes(), f'Rebuild ZIP for {name}'
        archive.extractall(out)

    def run(*args):
        result = subprocess.run(
            ['node', 'linerider-symphony/scripts/ride.cjs', *args, '--no-engine'],
            cwd=out, check=True, stdout=subprocess.PIPE, text=True)
        return json.loads(result.stdout)

    first = run('demo', 'first')
    assert (first['physics'], first['hits'], first['targets']) == ('recorded', 12, 12)
    example = out / 'first'
    cues = (example / 'cues.csv').read_text('utf-8')
    for before, after in [('3.120,B', '3.120,A'), ('3.900,A', '3.900,B'), ('4.680,B', '4.680,A')]:
        assert cues.count(before) == 1
        cues = cues.replace(before, after)
    (out / 'new.csv').write_text(cues, encoding='utf-8')
    second = run('revise', 'first', 'second', '--cues', 'new.csv')
    assert (second['physics'], second['layout']) == ('not run', 'steps')
    assert not (out / 'second' / 'poses.json').exists()
    assert (example / 'soundtrack.wav').read_bytes() == (out / 'second' / 'soundtrack.wav').read_bytes()
    a, b = [json.loads((out / d / 'plan.json').read_bytes())['targets'] for d in ('first', 'second')]
    assert [t['frame'] for t in a] == [t['frame'] for t in b]
    assert [x['frame'] for x, y in zip(a, b) if x['rider'] != y['rider']] == [165, 196, 227]
    fresh = run('make', 'linerider-symphony/assets/swallows.mid', 'new', '--together')
    assert fresh['physics'] == 'not run'
    end = json.loads((out / 'new' / 'plan.json').read_bytes())['targets'][-2:]
    assert {x['rider'] for x in end} == {'A', 'B'} and end[0]['frame'] == end[1]['frame']
    print('Skill ZIP matches the source. Demo, three cue edits and a new MIDI take passed.')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as directory:
        check(Path(directory))
