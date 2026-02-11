# Smart Notes

Small fullstack notes project / Небольшой fullstack-проект заметок

## Features / Что умеет

- register and login / регистрация и вход
- create notes (title + description) / создание заметок (заголовок + описание)
- delete notes / удаление заметок
- raise and lower note priority / повышение и понижение приоритета заметок
- Russian and English interface / русский и английский язык интерфейса
- each user sees only their own notes / каждый пользователь видит только свои заметки

Tech stack / Технологии:
- frontend: HTML, CSS, JavaScript
- backend: Python (Flask), SQLite

## Run / Запуск

```bash
cd smart_notes
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py
```

Open / Открыть: `http://127.0.0.1:8000`
