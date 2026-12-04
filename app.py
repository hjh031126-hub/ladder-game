"""사다리타기 게임 - Flask 서버

실행 방법:
    python app.py
    브라우저에서 http://127.0.0.1:5000 접속
"""

import random

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

MIN_PLAYERS = 2
MAX_PLAYERS = 10
ROWS = 14  # 사다리의 가로줄(단계) 수


def generate_rungs(n: int, rows: int) -> list[list[bool]]:
    """사다리의 가로선을 무작위로 생성한다.

    rungs[h][i] == True 이면 h번째 단계에서 i번 세로줄과 i+1번 세로줄이 가로선으로 연결된다.
    같은 단계에서 가로선이 연속으로 겹치지 않도록 한다.
    """
    rungs = []
    for _ in range(rows):
        row = [False] * (n - 1)
        for i in range(n - 1):
            if i > 0 and row[i - 1]:
                continue
            row[i] = random.random() < 0.5
        rungs.append(row)
    return rungs


def trace_path(rungs: list[list[bool]], start: int) -> tuple[int, list[int]]:
    """start 번 세로줄에서 출발했을 때 도착 위치와 단계별 경로를 계산한다.

    반환값: (도착 세로줄 인덱스, [각 단계 직후의 위치 목록])
    """
    pos = start
    positions = [pos]
    for row in rungs:
        if pos < len(row) and row[pos]:
            pos += 1          # 오른쪽 가로선 타기
        elif pos > 0 and row[pos - 1]:
            pos -= 1          # 왼쪽 가로선 타기
        positions.append(pos)
    return pos, positions


def build_ladder(n: int) -> dict:
    rungs = generate_rungs(n, ROWS)
    ends, paths = [], []
    for start in range(n):
        end, positions = trace_path(rungs, start)
        ends.append(end)
        paths.append(positions)
    return {"rows": ROWS, "rungs": rungs, "ends": ends, "paths": paths}


@app.route("/")
def index():
    return render_template(
        "index.html",
        min_players=MIN_PLAYERS,
        max_players=MAX_PLAYERS,
    )


@app.route("/api/ladder", methods=["POST"])
def api_ladder():
    data = request.get_json(silent=True) or {}
    names = [str(x).strip() for x in data.get("names", [])]
    results = [str(x).strip() for x in data.get("results", [])]

    n = len(names)
    if not (MIN_PLAYERS <= n <= MAX_PLAYERS):
        return jsonify({"error": f"참여자는 {MIN_PLAYERS}~{MAX_PLAYERS}명이어야 합니다."}), 400
    if any(name == "" for name in names):
        return jsonify({"error": "모든 참여자 이름을 입력해주세요."}), 400
    if len(results) != n or any(r == "" for r in results):
        return jsonify({"error": "결과 항목을 참여자 수만큼 모두 입력해주세요."}), 400

    ladder = build_ladder(n)
    ladder["names"] = names
    ladder["results"] = results
    return jsonify(ladder)


if __name__ == "__main__":
    app.run(debug=True)
