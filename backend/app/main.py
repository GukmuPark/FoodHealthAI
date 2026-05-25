from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


class MacroNutrition(BaseModel):
    carbs: int
    protein: int
    fat: int


class Nutrient(BaseModel):
    name: str
    amount: str


class NutritionAnalysis(BaseModel):
    foodName: str
    summary: str
    calories: int
    macros: MacroNutrition
    nutrients: list[Nutrient]
    confidence: float


app = FastAPI(title="FoodHealthAI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/analyze", response_model=NutritionAnalysis)
async def analyze_food(image: UploadFile = File(...)) -> NutritionAnalysis:
    # Consume the uploaded file so the endpoint exercises the real upload path.
    # The contents are intentionally ignored until a real analyzer is connected.
    await image.read()

    return NutritionAnalysis(
        foodName="Grilled chicken salad",
        summary="Lean protein with fresh vegetables and a light dressing.",
        calories=420,
        macros=MacroNutrition(carbs=24, protein=38, fat=18),
        nutrients=[
            Nutrient(name="Fiber", amount="7 g"),
            Nutrient(name="Sodium", amount="610 mg"),
            Nutrient(name="Vitamin C", amount="42 mg"),
        ],
        confidence=0.86,
    )

