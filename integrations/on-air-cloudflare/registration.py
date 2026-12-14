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
    window.title("SEEYA ON AIR · 관리자 등록")
    window.configure(bg="white", padx=24, pady=12)
    window.resizable(False, False)

    def label(message, size=11, color="#342631"):
        tk.Label(window, text=message, font=("Malgun Gothic", size),
                 bg="white", fg=color, pady=4).pack()

    label("SEEYA ON AIR  ·  관리자 등록", 15, "#833758")
    label("Google OTP 앱에서 + → QR 코드 스캔을 선택하세요.\n등록 후 방송 관리 페이지에 6자리 인증번호를 입력하세요.")
    scale = min(6, max(3, (window.winfo_screenheight()-395)//(len(lines)+8)))
    size = (len(lines)+8)*scale
    qr = tk.Canvas(window, width=size, height=size, bg="white", highlightthickness=0)
    qr.pack()
    for y, line in enumerate(lines, 4):
        for x, bit in enumerate(line, 4):
            if bit == "1":
                qr.create_rectangle(x*scale, y*scale, (x+1)*scale, (y+1)*scale,
                                    fill="black", outline="")

    label("일회용 복구 코드 5개를 별도로 보관하세요.", 11, "#833758")
    for code in data["codes"]:
        tk.Label(window, text=code, bg="white", fg="#302630", font=("Consolas", 13)).pack()
    label("QR과 코드는 누구에게도 보내지 마세요.\n창을 닫으면 다시 볼 수 없습니다.", 10)

    def finish():
        if messagebox.askyesno("SEEYA ON AIR", "로그인과 복구 코드 보관을 마쳤나요?\n창을 닫으면 다시 볼 수 없습니다.", default="no"):
            window.destroy()

    tk.Button(window, text="등록 및 보관 완료", command=finish, bg="#803254", fg="white",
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
