# 사다리타기 (Ladder Game)

Python Flask와 HTML/CSS/JavaScript로 만든 웹 기반 사다리타기 게임입니다.
참여자 이름과 결과를 입력하면 사다리를 생성하고, 애니메이션으로 최종 결과를 보여줍니다.

## 주요 기능

- 참여자 인원수 입력 (2~10명)
- 참여자 이름 및 결과 항목 입력
- 무작위 사다리 생성 및 시각화 (Canvas)
- 사다리 타기 애니메이션
- 최종 결과 팝업 창
- 결과 확정 시 팡파레 사운드 및 컨페티(꽃가루) 효과

## 폴더 구조

```
LADDER/
├─ app.py              # Flask 서버 및 사다리 생성 로직
├─ requirements.txt    # 필요한 패키지 목록
├─ read.md             # 프로젝트 설명서
├─ .vscode/
│  └─ settings.json    # VSCode Python 설정
├─ templates/
│  └─ index.html       # 메인 화면
└─ static/
   ├─ style.css        # 스타일
   └─ script.js        # 사다리 그리기/애니메이션/사운드
```

## 실행 방법

### 1. 사전 준비
- Python 3.9 이상
- VSCode 및 Python 확장 프로그램

### 2. 가상환경 생성 (권장)

```powershell
cd C:\Users\mi031\Downloads\LADDER
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 3. 패키지 설치

```powershell
pip install -r requirements.txt
```

### 4. 서버 실행

```powershell
python app.py
```

브라우저에서 아래 주소로 접속합니다.

```
http://127.0.0.1:5000
```

VSCode에서는 `app.py`를 연 상태에서 우측 상단 ▶ 버튼(Run Python File)을 눌러도 됩니다.

## 사용 방법

1. 참여자 인원수를 입력합니다 (2~10명).
2. 참여자 이름과 결과 항목을 각각 입력합니다.
3. **사다리 만들기** 버튼을 누릅니다.
4. **시작** 버튼을 누르면 사다리 타기가 진행됩니다.
5. 결과가 결정되면 팝업과 함께 팡파레, 컨페티 효과가 나타납니다.

## 기술 스택

- Backend: Python, Flask
- Frontend: HTML, CSS, JavaScript (Canvas, Web Audio API)

## 라이선스

자유롭게 사용할 수 있습니다.
