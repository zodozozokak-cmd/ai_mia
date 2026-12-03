import os
import queue
import sys
import threading

from astra_engine import AstraEngine


def resource_dir():
    if getattr(sys, "frozen", False):
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))


class Chat:
    def __init__(self):
        d = resource_dir()
        self.engine = AstraEngine(
            os.path.join(d, "astra_weights.npz"),
            os.path.join(d, "corpus.txt"),
        )

    def sanitize(self, text):
        allowed = set(self.engine.stoi)
        text = text.replace("—", "—").replace("–", "—")
        return "".join(c for c in text if c in allowed).strip()

    def reply(self, user_text, temperature=0.6, max_tokens=200):
        clean = self.sanitize(user_text)
        if clean:
            prompt = f"— {clean} —"
        else:
            prompt = "Привет"
        out = self.engine.generate(prompt, max_tokens, temperature=temperature)
        answer = out[len(prompt):]
        answer = answer.split("\n")[0].strip()
        if not answer:
            out = self.engine.generate(prompt, max_tokens, temperature=0.9)
            answer = out[len(prompt):].split("\n")[0].strip()
        return answer


def run_cli():
    chat = Chat()
    print("Астра готова! (команда «выход» завершает диалог)")
    while True:
        try:
            text = input("Вы: ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not text:
            continue
        if text.lower() in ("выход", "exit", "quit"):
            break
        print("Астра:", chat.reply(text), flush=True)


def run_gui():
    import tkinter as tk
    from tkinter import scrolledtext

    chat = Chat()
    root = tk.Tk()
    root.title("Астра — нейросеть-чат")
    root.geometry("560x520")
    root.configure(bg="#1e1f2b")

    header = tk.Label(
        root, text="Астра · 759 357 параметров · обучена с нуля",
        bg="#1e1f2b", fg="#9aa0ff", font=("Segoe UI", 10),
    )
    header.pack(pady=(10, 4))

    log = scrolledtext.ScrolledText(
        root, bg="#14151f", fg="#e8e8f0", font=("Segoe UI", 11),
        wrap="word", state="disabled", relief="flat", padx=12, pady=10,
    )
    log.pack(fill="both", expand=True, padx=12, pady=6)
    log.tag_config("user", foreground="#7ec8ff")
    log.tag_config("bot", foreground="#b8ffc8")
    log.tag_config("info", foreground="#888899", font=("Segoe UI", 9))

    bottom = tk.Frame(root, bg="#1e1f2b")
    bottom.pack(fill="x", padx=12, pady=(0, 12))

    entry = tk.Entry(bottom, bg="#2a2b3a", fg="#e8e8f0", font=("Segoe UI", 11), relief="flat")
    entry.pack(side="left", fill="x", expand=True, ipady=7, padx=(0, 8))
    entry.focus()

    send_btn = tk.Button(
        bottom, text="Отправить", command=lambda: None,
        bg="#5b6cff", fg="white", font=("Segoe UI", 10, "bold"),
        relief="flat", padx=14, pady=4,
    )

    q = queue.Queue()

    def worker(text):
        q.put(chat.reply(text))

    def poll():
        try:
            answer = q.get_nowait()
        except queue.Empty:
            root.after(80, poll)
            return
        log.configure(state="normal")
        log.insert("end", "Астра: ", "bot")
        log.insert("end", answer + "\n\n", "bot")
        log.see("end")
        log.configure(state="disabled")
        send_btn.configure(state="normal")
        entry.focus()

    def send(event=None):
        text = entry.get().strip()
        if not text or send_btn["state"] == "disabled":
            return
        entry.delete(0, "end")
        log.configure(state="normal")
        log.insert("end", f"Вы: {text}\n", "user")
        log.insert("end", "Астра думает…\n", "info")
        log.see("end")
        log.configure(state="disabled")
        send_btn.configure(state="disabled")
        threading.Thread(target=worker, args=(text,), daemon=True).start()
        root.after(80, poll)

    send_btn.configure(command=send)
    send_btn.pack(side="right")
    entry.bind("<Return>", send)

    log.configure(state="normal")
    log.insert("end", "Привет! Я Астра — маленькая нейросеть. Спроси меня о чём-нибудь!\n\n", "bot")
    log.configure(state="disabled")

    root.mainloop()


if __name__ == "__main__":
    if "--cli" in sys.argv or os.environ.get("ASTRA_CLI") == "1":
        run_cli()
    else:
        run_gui()
