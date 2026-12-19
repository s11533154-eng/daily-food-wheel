import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
const CATEGORY_IDS = ['lunch', 'dinner', 'dessert', 'noodles', 'breakfast', 'late_night'];
const DEFAULT_FOOD_ITEMS = {
  breakfast: [
    { id: 'bf_1', name: '鮪魚玉米蛋餅', icon: '🌯', tags: ['經典酥脆', '平價必點'], active: true },
    { id: 'bf_2', name: '古早味紫米飯糰', icon: '🍙', tags: ['份量超足', '傳統中式'], active: true },
    { id: 'bf_3', name: '鐵板黑椒麵加蛋', icon: '🍳', tags: ['熱騰騰', '香辣開胃'], active: true },
    { id: 'bf_4', name: '美式早午餐大拼盤', icon: '🥞', tags: ['儀式感', '炒蛋培根'], active: true },
    { id: 'bf_5', name: '招牌起司肉蛋吐司', icon: '🥪', tags: ['濃郁起司', '現烤現做'], active: true },
    { id: 'bf_6', name: '燒餅夾蔥蛋油條', icon: '🥟', tags: ['外酥內軟', '豆漿絕配'], active: true },
    { id: 'bf_7', name: '希臘優格燕麥碗', icon: '🫐', tags: ['清爽低卡', '健康少負擔'], active: true },
    { id: 'bf_8', name: '超商熱壓吐司鮮食', icon: '☕', tags: ['快速便利', '趕時間首選'], active: true }
  ],
  lunch: [
    { id: 'lu_1', name: '酥炸厚切排骨便當', icon: '🍱', tags: ['三菜一蛋', '經典台式'], active: true },
    { id: 'lu_2', name: '濃郁日式豚骨拉麵', icon: '🍜', tags: ['炙燒叉燒', '濃醇高湯'], active: true },
    { id: 'lu_3', name: '招牌酥脆鍋貼水餃', icon: '🥟', tags: ['酸辣湯絕配', '飽足感'], active: true },
    { id: 'lu_4', name: '韓式石鍋拌飯', icon: '🥘', tags: ['香脆鍋巴', '甜辣開胃'], active: true },
    { id: 'lu_5', name: '奶油白醬培根義大利麵', icon: '🍝', tags: ['奶香濃郁', '義式風情'], active: true },
    { id: 'lu_6', name: '紅燒半筋半肉牛肉麵', icon: '🥩', tags: ['大塊軟嫩', '湯頭甘甜'], active: true },
    { id: 'lu_7', name: '星馬海南雞飯', icon: '🍗', tags: ['嫩滑多汁', '香蔥薑醬'], active: true },
    { id: 'lu_8', name: '舒肥雞胸低卡健康餐盒', icon: '🥗', tags: ['高蛋白', '少油少鹽'], active: true },
    { id: 'lu_9', name: '經典古早味滷肉飯', icon: '🍚', tags: ['滿滿膠質', '銅板美食'], active: true }
  ],
  dinner: [
    { id: 'di_1', name: '暖心個人小火鍋', icon: '🍲', tags: ['暖胃首選', '菜盤豐富'], active: true },
    { id: 'di_2', name: '日式居酒屋串燒', icon: '🍢', tags: ['炭火香氣', '下班放鬆'], active: true },
    { id: 'di_3', name: '熱鬧台式百元熱炒', icon: '🍤', tags: ['鑊氣十足', '白飯殺手'], active: true },
    { id: 'di_4', name: '重慶道地麻辣燙', icon: '🌶️', tags: ['香麻帶勁', '自選好料'], active: true },
    { id: 'di_5', name: '韓式洋釀炸雞配披薩', icon: '🍕', tags: ['酥脆多汁', '大口滿足'], active: true },
    { id: 'di_6', name: '壽喜燒和牛吃到飽', icon: '🥩', tags: ['甜鹹醬汁', '滑順蛋液'], active: true },
    { id: 'di_7', name: '炙燒厚切鐵板牛排', icon: '🥩', tags: ['滋滋作響', '黑椒蘑菇'], active: true },
    { id: 'di_8', name: '炙燒焦糖鮭魚丼飯', icon: '🍣', tags: ['油脂豐厚', '入口即化'], active: true },
