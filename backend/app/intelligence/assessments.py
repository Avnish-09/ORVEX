from dataclasses import dataclass


@dataclass(frozen=True)
class Question:
    id: str
    prompt: str
    choices: tuple[tuple[str, str], ...]


ASSESSMENT_VERSION = "m4-v1"
QUESTION_BANK: dict[str, tuple[str, tuple[Question, ...]]] = {
    "python-fundamentals": ("Python fundamentals", (
        Question("q1", "Which built-in type is an ordered, mutable collection?", (("list", "List"), ("tuple", "Tuple"), ("str", "String"))),
        Question("q2", "Which built-in function returns the number of items?", (("len", "len()"), ("size", "size()"), ("count", "count()"))),
        Question("q3", "Which built-in type stores key–value pairs?", (("dict", "Dictionary"), ("set", "Set"), ("float", "Float"))),
    )),
    "sql-fundamentals": ("SQL fundamentals", (
        Question("q1", "Which clause filters rows before grouping?", (("where", "WHERE"), ("order", "ORDER BY"), ("limit", "LIMIT"))),
        Question("q2", "Which aggregate counts rows?", (("count", "COUNT()"), ("sum", "SUM()"), ("avg", "AVG()"))),
        Question("q3", "Which operation combines rows from related tables?", (("join", "JOIN"), ("union", "UNION"), ("index", "INDEX"))),
    )),
    "data-analysis": ("Data analysis", (
        Question("q1", "Which measure is less affected by extreme outliers?", (("median", "Median"), ("mean", "Mean"), ("range", "Range"))),
        Question("q2", "What should be checked before calculating a summary when records may be absent?", (("missing", "Missing values"), ("colors", "Chart colors"), ("labels", "Column labels only"))),
        Question("q3", "Which is a useful way to inspect a time trend?", (("visualize", "Visualize it with a suitable chart"), ("discard", "Discard the time field"), ("average", "Replace every value with the overall average"))),
    )),
    "communication": ("Professional communication", (
        Question("q1", "What should guide the amount of context in a message?", (("audience", "The audience and their decision"), ("length", "The longest message possible"), ("jargon", "The most technical language"))),
        Question("q2", "What is a constructive response to an unclear request?", (("clarify", "Ask a focused clarifying question"), ("guess", "Make an unspoken assumption"), ("delay", "Ignore it until later"))),
        Question("q3", "What strengthens a factual claim in a project update?", (("evidence", "A specific result or evidence"), ("adjective", "A stronger adjective"), ("promise", "An unsupported promise"))),
    )),
}


def public_assessment(skill_code: str) -> dict | None:
    record = QUESTION_BANK.get(skill_code)
    if not record:
        return None
    title, questions = record
    return {
        "skill_code": skill_code,
        "title": title,
        "version": ASSESSMENT_VERSION,
        "question_count": len(questions),
        "verification_policy": "At least 2 of 3 correct awards foundational assessment-verified evidence (level 1).",
        "questions": [{"id": question.id, "prompt": question.prompt,
                       "choices": [{"value": value, "label": label} for value, label in question.choices]}
                      for question in questions],
    }


def answers_match_question_bank(skill_code: str, answers: dict[str, str]) -> bool:
    record = QUESTION_BANK.get(skill_code)
    if not record:
        return False
    _, questions = record
    by_id = {question.id: question for question in questions}
    if set(answers) != set(by_id):
        return False
    return all(answer in {value for value, _ in by_id[question_id].choices}
               for question_id, answer in answers.items())
