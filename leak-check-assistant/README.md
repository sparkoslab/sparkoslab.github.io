# Leak Check

Which files in your Git project could an AI app have picked up?

On December 31, 2026, [Mooth showed](https://mooth.ai/blog/chatgpt-desktop-privacy-switch-bypass) that ChatGPT Desktop sent local code changes to OpenAI with training and analytics turned off. OpenAI [confirmed the bug](https://blog.gridinsoft.com/codex-sent-code-analytics-off/), switched the feature off, and said it was deleting the data. New files that Git wasn't told to ignore went whole.

Leak Check shows which of your files fit that description today, puts names like `.env.local` and `server.key` first, and writes the `.gitignore` lines.

## Use it

Open <https://sparkoslab.github.io/leak-check-assistant/>, then run this in your project and paste what it prints:

```bash
git status --porcelain=v1 --untracked-files=all
```

It lists file names, never contents. The check runs in the page and sends nothing. To run your own copy:

```bash
git clone https://github.com/sparkoslab/sparkoslab.github.io
cd sparkoslab.github.io/leak-check-assistant
python3 -m http.server 8379
```

Open <http://localhost:8379>.

## The assistant

Under the check is a chat that can explain your list. It uses the AI model you choose, with your own key, and sends your messages and the file names to it. With a model on your own computer they stay there.

To use your own model, open AI model settings (Model and Provider URL are under Advanced settings) and fill in:

| Field | What to enter |
|---|---|
| API key | Any word, such as `local`. The field can't be empty |
| Model | The name your model server uses |
| Provider URL | Its OpenAI-style address, such as `http://localhost:11434/v1` for Ollama |

Your model server must accept requests from web pages (CORS). In Ollama that is the `OLLAMA_ORIGINS` setting. Each answer has 90 seconds to finish, so pick a model that runs well on your computer.

It is an open agentic website: other sites' agents can call its `check_file_list` action. That action checks only the text they send, and can't see what you pasted.

## What it can't tell you

- What was really sent. It reads names, not network traffic.
- What the project looked like last week.
- Whether a file holds a real secret. It goes by the name, so a secret in `config.py` is not marked.
- What is inside a folder Git lists as one line, such as another Git project. The page says so when that happens.

If a real key was in a file that may have been sent, replace the key and revoke the old one. Deleting the file is not enough.

## Tests

```bash
node --test "tests/*.test.mjs"
```

14 tests, no packages to install. They build real Git projects with changed, renamed, deleted and ignored files and 300 odd file names (spaces, quotes, emoji, line breaks), then check that Git itself obeys the `.gitignore` lines. A list of 200,000 files is read in full.

The chat was tested on December 31, 2026 in headless Chrome with a real model on our own hardware (Muse Glimmer 1.5 30B, through a small local relay): 15 situations, three times each, including a file name that tries to give the AI orders. It named no file that wasn't on the list. It can miswrite a name that contains `<` or `>`, so copy `.gitignore` lines from the page's own box.

Not tried yet: Windows, Safari, Firefox, Ollama, and other models.

## License

MIT. The `runtime/` folder and `bridge/action-bridge.html` come from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (Apache 2.0, see `runtime/LICENSE.txt`), and so do parts of `site.js` and `assistant.css`.

Made by [Spark OS Lab](https://github.com/sparkoslab), which makes [Spark OS](https://github.com/sparkoslab/spark-os): apps for your home that run on your own computer.
