# FoodHealthAI

Expo React Native TypeScript 모바일 앱과 FastAPI 백엔드로 구성된 음식 사진 영양 분석 mock 프로젝트입니다.

처음 버전은 OpenAI API를 연결하지 않고, 모바일 앱에서 촬영한 이미지를 FastAPI 서버로 업로드하면 서버가 고정된 mock 영양 분석 JSON을 반환합니다.

## 폴더 구조

```text
FoodHealthAI/
  app-mobile/   # iOS/Android Expo React Native TypeScript 앱
  backend/      # Python FastAPI 서버
```

## 1. 백엔드 실행

```bash
cd backend
python -m venv .venv
```

Windows PowerShell:

```bash
.\.venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
source .venv/bin/activate
```

의존성 설치:

```bash
pip install -r requirements.txt
```

서버 실행:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

확인:

```bash
curl http://localhost:8000/health
```

## 2. 모바일 앱 실행

```bash
cd app-mobile
npm install
```

API 주소를 환경변수로 지정합니다.

iOS Simulator:

```bash
$env:EXPO_PUBLIC_API_BASE_URL="http://localhost:8000"
npx expo start
```

Android Emulator:

```bash
$env:EXPO_PUBLIC_API_BASE_URL="http://10.0.2.2:8000"
npx expo start
```

실제 기기:

```bash
$env:EXPO_PUBLIC_API_BASE_URL="http://YOUR_COMPUTER_LAN_IP:8000"
npx expo start
```

macOS/Linux에서는 환경변수를 이렇게 지정합니다.

```bash
EXPO_PUBLIC_API_BASE_URL="http://localhost:8000" npx expo start
```

Expo 개발 서버가 뜨면 터미널 안내에 따라 iOS Simulator, Android Emulator, 또는 Expo Go에서 실행합니다.

## 사용 흐름

1. 백엔드를 먼저 실행합니다.
2. 모바일 앱을 실행합니다.
3. `사진 촬영` 버튼으로 음식 사진을 찍습니다.
4. 촬영 이미지 미리보기를 확인합니다.
5. `분석하기` 버튼을 누릅니다.
6. FastAPI 서버가 mock 영양 분석 JSON을 반환하고 앱이 결과 화면을 표시합니다.

## API

### `GET /health`

서버 상태 확인용 엔드포인트입니다.

### `POST /analyze`

`multipart/form-data`로 `image` 파일을 업로드합니다.

응답 예시:

```json
{
  "foodName": "Grilled chicken salad",
  "summary": "Lean protein with fresh vegetables and a light dressing.",
  "calories": 420,
  "macros": {
    "carbs": 24,
    "protein": 38,
    "fat": 18
  },
  "nutrients": [
    { "name": "Fiber", "amount": "7 g" },
    { "name": "Sodium", "amount": "610 mg" },
    { "name": "Vitamin C", "amount": "42 mg" }
  ],
  "confidence": 0.86
}
```

