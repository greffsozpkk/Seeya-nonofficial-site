# One-time local display. All enrollment data comes from enroll.mjs over stdin.
import json
import sys
import tkinter as tk
from tkinter import messagebox


def main():
    data = json.loads(sys.stdin.readline())
    lines = data["lines"]
    window = tk.Tk()
    window.withdraw()
    window.title("SEEYA ON AIR · 관리자 등록" if lines else "SEEYA ON AIR · 새 복구 코드")
    window.configure(bg="white", padx=24, pady=12)
    window.resizable(False, False)

    def label(message, size=11, color="#342631"):
        tk.Label(window, text=message, font=("Malgun Gothic", size),
                 bg="white", fg=color, pady=4).pack()

    if lines:
        label("SEEYA ON AIR  ·  관리자 등록", 15, "#833758")
        label("Google OTP 앱에서 + → QR 코드 스캔을 선택하세요.\n등록 후 방송 관리 페이지에 6자리 인증번호를 입력하세요.")
        scale = min(6, max(2, (window.winfo_screenheight()-510)//(len(lines)+8)))
        size = (len(lines)+8)*scale
        qr = tk.Canvas(window, width=size, height=size, bg="white", highlightthickness=0)
        qr.pack()
        for y, line in enumerate(lines, 4):
            for x, bit in enumerate(line, 4):
                if bit == "1":
                    qr.create_rectangle(x*scale, y*scale, (x+1)*scale, (y+1)*scale,
                                        fill="black", outline="")

    else:
        label("SEEYA ON AIR  ·  새 복구 코드", 15, "#833758")
        label("Google OTP는 그대로 사용하세요.\n이전에 발급한 복구 코드는 사용할 수 없습니다.", 10)

    codes = data["codes"]
    status = tk.StringVar(value="한 번에 하나씩 사용할 수 있습니다. 안전한 곳에 보관하세요.")

    def copy_codes(value, message):
        try:
            window.clipboard_clear()
            window.clipboard_append(value)
            status.set(message)
        except tk.TclError:
            status.set("복사하지 못했습니다. 코드를 선택하고 Ctrl+C를 눌러 주세요.")

    bar = tk.Frame(window, bg="white")
    bar.pack(fill="x", pady=(4, 5))
    tk.Label(bar, text="일회용 복구 코드 5개", font=("Malgun Gothic", 11, "bold"),
             bg="white", fg="#833758").pack(side="left")
    copy_all = tk.Button(bar, text="5개 모두 복사", bg="#803254", fg="white", relief="flat",
                         font=("Malgun Gothic", 10), padx=10,
                         command=lambda: copy_codes("\n".join(codes), "코드 5개를 복사했습니다. 안전한 곳에 붙여넣으세요."))
    copy_all.pack(side="right")
    buttons = []
    for i, code in enumerate(codes, 1):
        row = tk.Frame(window, bg="white")
        row.pack(fill="x", pady=2)
        field = tk.Entry(row, width=37, font=("Consolas", 12), relief="flat",
                         fg="#302630", readonlybackground="#faf5f7", justify="center")
        field.insert(0, code)
        field.configure(state="readonly")
        field.pack(side="left", fill="x", expand=True, ipady=4)
        button = tk.Button(row, text="복사", font=("Malgun Gothic", 10), relief="flat",
                           bg="#f6e6ef", fg="#702749", padx=10,
                           command=lambda c=code, n=i: copy_codes(c, f"{n}번째 코드를 복사했습니다."))
        button.pack(side="right", padx=(8, 0))
        buttons.append(button)
    tk.Label(window, textvariable=status, bg="white", fg="#803254", font=("Malgun Gothic", 10),
             pady=4).pack()
    label("코드는 누구에게도 보내지 마세요. 창을 닫으면 다시 볼 수 없습니다.", 9)

    if "--check" in sys.argv:
        # Exercise the actual buttons without accessing the system clipboard.
        copied = []
        window.clipboard_clear = copied.clear
        window.clipboard_append = copied.append
        for button, code in zip(buttons, codes):
            button.invoke()
            if copied != [code]:
                sys.exit(1)
        copy_all.invoke()
        if len(copied) != 1 or copied[0].splitlines() != codes:
            sys.exit(1)

    def finish():
        if messagebox.askyesno("SEEYA ON AIR", "복구 코드 보관을 마쳤나요?\n창을 닫으면 다시 볼 수 없습니다.", default="no"):
            window.destroy()

    tk.Button(window, text="등록 및 보관 완료" if lines else "보관 완료", command=finish, bg="#803254", fg="white",
              font=("Malgun Gothic", 11), relief="flat", padx=18, pady=5).pack()
    window.protocol("WM_DELETE_WINDOW", finish)
    window.update_idletasks()
    print("ready", flush=True)
    if sys.stdin.readline().strip() != "show":
        sys.exit(1)
    if "--check" not in sys.argv:
        window.deiconify()
        window.lift()
        window.mainloop()


if __name__ == "__main__":
    main()
