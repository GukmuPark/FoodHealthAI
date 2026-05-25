import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type AnalysisResult = {
  foodName: string;
  summary: string;
  calories: number;
  macros: {
    carbs: number;
    protein: number;
    fat: number;
  };
  nutrients: Array<{
    name: string;
    amount: string;
  }>;
  confidence: number;
};

type PickedImage = {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
};

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';
const isWeb = Platform.OS === 'web';

export default function App() {
  const [image, setImage] = useState<PickedImage | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const canAnalyze = useMemo(() => Boolean(image && !isAnalyzing), [image, isAnalyzing]);

  const setPickedImage = (asset: ImagePicker.ImagePickerAsset) => {
    setImage({
      uri: asset.uri,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
    });
    setResult(null);
  };

  const pickFoodImage = async () => {
    if (isWeb) {
      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.85,
      });

      if (!pickerResult.canceled && pickerResult.assets.length > 0) {
        setPickedImage(pickerResult.assets[0]);
      }

      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('권한 필요', '음식 사진 촬영을 위해 카메라 권한을 허용해 주세요.');
      return;
    }

    const pickerResult = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });

    if (!pickerResult.canceled && pickerResult.assets.length > 0) {
      setPickedImage(pickerResult.assets[0]);
    }
  };

  const analyzeImage = async () => {
    if (!image) {
      return;
    }

    setIsAnalyzing(true);

    try {
      const formData = new FormData();

      if (isWeb) {
        const imageResponse = await fetch(image.uri);
        const blob = await imageResponse.blob();
        formData.append('image', blob, image.fileName ?? 'food-photo.jpg');
      } else {
        formData.append('image', {
          uri: image.uri,
          name: image.fileName ?? 'food-photo.jpg',
          type: image.mimeType ?? 'image/jpeg',
        } as unknown as Blob);
      }

      const response = await fetch(`${API_BASE_URL}/analyze`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const analysis = (await response.json()) as AnalysisResult;
      setResult(analysis);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('분석 실패', `서버 요청 중 문제가 발생했습니다.\n${message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>FoodHealthAI</Text>
          <Text style={styles.subtitle}>
            {isWeb ? '음식 사진을 선택하고 mock 영양 분석 결과를 확인하세요.' : '음식 사진을 촬영하고 mock 영양 분석 결과를 확인하세요.'}
          </Text>
        </View>

        <View style={styles.previewArea}>
          {image ? (
            <Image source={{ uri: image.uri }} style={styles.previewImage} />
          ) : (
            <View style={styles.emptyPreview}>
              <Text style={styles.emptyPreviewText}>{isWeb ? '선택한 이미지 미리보기' : '촬영한 이미지 미리보기'}</Text>
            </View>
          )}
        </View>

        <View style={styles.actions}>
          <Pressable style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]} onPress={pickFoodImage}>
            <Text style={styles.buttonText}>{image ? (isWeb ? '다시 선택' : '다시 촬영') : isWeb ? '사진 선택' : '사진 촬영'}</Text>
          </Pressable>

          <Pressable
            disabled={!canAnalyze}
            style={({ pressed }) => [
              styles.button,
              styles.primaryButton,
              (!canAnalyze || pressed) && styles.primaryButtonDimmed,
            ]}
            onPress={analyzeImage}
          >
            {isAnalyzing ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.primaryButtonText}>분석하기</Text>}
          </Pressable>
        </View>

        {result && (
          <View style={styles.resultPanel}>
            <View style={styles.resultHeader}>
              <View>
                <Text style={styles.resultLabel}>분석 결과</Text>
                <Text style={styles.foodName}>{result.foodName}</Text>
              </View>
              <Text style={styles.confidence}>{Math.round(result.confidence * 100)}%</Text>
            </View>

            <Text style={styles.summary}>{result.summary}</Text>

            <View style={styles.calorieRow}>
              <Text style={styles.calorieNumber}>{result.calories}</Text>
              <Text style={styles.calorieUnit}>kcal</Text>
            </View>

            <View style={styles.macroGrid}>
              <MacroCard label="Carbs" value={`${result.macros.carbs} g`} />
              <MacroCard label="Protein" value={`${result.macros.protein} g`} />
              <MacroCard label="Fat" value={`${result.macros.fat} g`} />
            </View>

            <View style={styles.nutrients}>
              {result.nutrients.map((nutrient) => (
                <View key={nutrient.name} style={styles.nutrientRow}>
                  <Text style={styles.nutrientName}>{nutrient.name}</Text>
                  <Text style={styles.nutrientAmount}>{nutrient.amount}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function MacroCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.macroCard}>
      <Text style={styles.macroLabel}>{label}</Text>
      <Text style={styles.macroValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f7f4ee',
  },
  container: {
    gap: 18,
    marginHorizontal: 'auto',
    maxWidth: 760,
    padding: 20,
    width: '100%',
  },
  header: {
    gap: 8,
    paddingTop: 12,
  },
  title: {
    color: '#17211c',
    fontSize: 32,
    fontWeight: '800',
  },
  subtitle: {
    color: '#526058',
    fontSize: 16,
    lineHeight: 23,
  },
  previewArea: {
    backgroundColor: '#ffffff',
    borderColor: '#ddd7ca',
    borderRadius: 8,
    borderWidth: 1,
    height: 320,
    overflow: 'hidden',
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
  emptyPreview: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  emptyPreviewText: {
    color: '#7e887f',
    fontSize: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#cfc8ba',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 14,
  },
  buttonPressed: {
    opacity: 0.75,
  },
  buttonText: {
    color: '#17211c',
    fontSize: 16,
    fontWeight: '700',
  },
  primaryButton: {
    backgroundColor: '#256d4f',
    borderColor: '#256d4f',
  },
  primaryButtonDimmed: {
    opacity: 0.55,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  resultPanel: {
    backgroundColor: '#ffffff',
    borderColor: '#ddd7ca',
    borderRadius: 8,
    borderWidth: 1,
    gap: 16,
    padding: 18,
  },
  resultHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  resultLabel: {
    color: '#7b6757',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  foodName: {
    color: '#17211c',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  confidence: {
    backgroundColor: '#e7f1ec',
    borderRadius: 8,
    color: '#256d4f',
    fontSize: 15,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  summary: {
    color: '#526058',
    fontSize: 15,
    lineHeight: 22,
  },
  calorieRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 6,
  },
  calorieNumber: {
    color: '#17211c',
    fontSize: 44,
    fontWeight: '900',
  },
  calorieUnit: {
    color: '#526058',
    fontSize: 18,
    fontWeight: '700',
  },
  macroGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  macroCard: {
    backgroundColor: '#f4f7f2',
    borderRadius: 8,
    flex: 1,
    gap: 4,
    padding: 12,
  },
  macroLabel: {
    color: '#607065',
    fontSize: 13,
    fontWeight: '700',
  },
  macroValue: {
    color: '#17211c',
    fontSize: 18,
    fontWeight: '900',
  },
  nutrients: {
    borderTopColor: '#ece6dc',
    borderTopWidth: 1,
  },
  nutrientRow: {
    alignItems: 'center',
    borderBottomColor: '#ece6dc',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  nutrientName: {
    color: '#526058',
    fontSize: 15,
    fontWeight: '700',
  },
  nutrientAmount: {
    color: '#17211c',
    fontSize: 15,
    fontWeight: '800',
  },
});
