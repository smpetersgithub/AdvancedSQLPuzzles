"""Maintain the static quiz question bank using only the Python standard library.

Run `python tools/manage_quiz.py --help` from this package/repository.
Python is an authoring tool; quiz visitors do not need it.
"""
import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import sys

DEFAULT_BANK = Path(__file__).resolve().parents[1] / 'quiz' / 'data' / 'questions.json'

def revision(questions):
    return hashlib.sha256(json.dumps(questions, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]

def validate_bank(bank, check_revision=True):
    errors = []
    if not isinstance(bank, dict) or bank.get('schemaVersion') != 1:
        return ['schemaVersion must be 1.']
    questions = bank.get('questions')
    if not isinstance(questions, list) or not questions:
        return ['questions must be a nonempty array.']
    seen = set()
    for position, q in enumerate(questions, 1):
        prefix = f'Question {position}'
        if not isinstance(q, dict):
            errors.append(f'{prefix}: must be an object.')
            continue
        qid = q.get('id')
        prefix = str(qid or prefix)
        if not isinstance(qid, str) or not qid.strip() or qid in seen:
            errors.append(f'{prefix}: missing or duplicate ID.')
        if isinstance(qid, str):
            seen.add(qid)
        for key in ['category', 'topic', 'dialect', 'prompt', 'explanation']:
            if not isinstance(q.get(key), str) or not q[key].strip():
                errors.append(f'{prefix}: {key} must be nonempty text.')
        choices = q.get('choices')
        if not isinstance(choices, list) or len(choices) < 2:
            errors.append(f'{prefix}: supply at least two choices.')
            choices = []
        choice_ids = []
        for c in choices:
            if not isinstance(c, dict) or not isinstance(c.get('id'), str) or not c['id'] or not isinstance(c.get('text'), str) or not c['text'].strip():
                errors.append(f'{prefix}: each choice needs an ID and text.')
            else:
                choice_ids.append(c['id'])
        if len(set(choice_ids)) != len(choice_ids):
            errors.append(f'{prefix}: choice IDs must be unique.')
        answers = q.get('correctAnswers')
        if not isinstance(answers, list) or not answers or any(not isinstance(a, str) or a not in choice_ids for a in answers):
            errors.append(f'{prefix}: correctAnswers must name existing choices.')
        elif len(set(answers)) != len(answers):
            errors.append(f'{prefix}: correctAnswers contains duplicates.')
        contexts = q.get('contexts')
        if not isinstance(contexts, list):
            errors.append(f'{prefix}: contexts must be an array (it may be empty).')
        else:
            for c in contexts:
                if not isinstance(c, dict) or not isinstance(c.get('text'), str) or not c['text'].strip() or c.get('language') not in ['text', 'sql']:
                    errors.append(f'{prefix}: context needs text and language text/sql.')
        tables = q.get('tables')
        if not isinstance(tables, list):
            errors.append(f'{prefix}: tables must be an array (it may be empty).')
        else:
            for t in tables:
                if not isinstance(t, dict) or not isinstance(t.get('columns'), list) or not t['columns'] or not isinstance(t.get('rows'), list):
                    errors.append(f'{prefix}: table needs columns and rows.')
                    continue
                if any(not isinstance(col, str) or not col for col in t['columns']) or any(not isinstance(row, list) or len(row) != len(t['columns']) for row in t['rows']):
                    errors.append(f'{prefix}: table row lengths must match its named columns.')
    if check_revision and not errors and bank.get('revision') != revision(questions):
        errors.append('The revision is stale. Run the refresh command after editing questions.')
    return errors

def write_bank(path, bank):
    bank['revision'] = revision(bank['questions'])
    temp = path.with_suffix('.json.tmp')
    try:
        temp.write_text(json.dumps(bank, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        os.replace(temp, path)
    finally:
        if temp.exists():
            temp.unlink()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--bank', type=Path, default=DEFAULT_BANK, help='Path to questions.json')
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('validate', help='Check IDs, choices, keys, contexts, tables, and bank revision')
    commands.add_parser('summary', help='Print category and question totals')
    commands.add_parser('refresh', help='Validate edited content and update its revision')
    export = commands.add_parser('export-csv', help='Export a spreadsheet-friendly review copy')
    export.add_argument('destination', type=Path)
    add = commands.add_parser('add', help='Add a question object or array from a JSON file')
    add.add_argument('source', type=Path)
    args = parser.parse_args()
    try:
        bank = json.loads(args.bank.read_text(encoding='utf-8-sig'))
        if args.command == 'add':
            new = json.loads(args.source.read_text(encoding='utf-8-sig'))
            bank['questions'].extend(new if isinstance(new, list) else [new])
        errors = validate_bank(bank, check_revision=args.command not in ['refresh', 'add'])
        if errors:
            for error in errors:
                print(f'ERROR: {error}', file=sys.stderr)
            return 1
        if args.command in ['refresh', 'add']:
            write_bank(args.bank, bank)
            print(f'Saved {len(bank["questions"])} validated questions. Revision: {bank["revision"]}')
        elif args.command == 'summary':
            counts = {}
            for q in bank['questions']:
                counts[q['category']] = counts.get(q['category'], 0) + 1
            print(f'{len(bank["questions"])} questions across {len(counts)} categories')
            for category, count in counts.items():
                print(f'  {category}: {count}')
        elif args.command == 'export-csv':
            with args.destination.open('w', encoding='utf-8-sig', newline='') as file:
                writer = csv.writer(file)
                writer.writerow(['ID', 'Category', 'Dialect', 'Question', 'Choices', 'Correct answers', 'Explanation'])
                for q in bank['questions']:
                    writer.writerow([q['id'], q['category'], q['dialect'], q['prompt'], '\n'.join(f'{c["id"]}. {c["text"]}' for c in q['choices']), ', '.join(q['correctAnswers']), q['explanation']])
            print(f'Exported {args.destination}')
        else:
            print(f'PASS: {len(bank["questions"])} questions; IDs, answer keys, contexts, and revision are valid.')
        return 0
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f'ERROR: {error}', file=sys.stderr)
        return 1

if __name__ == '__main__':
    sys.exit(main())
