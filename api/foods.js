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
    { id: 'di_9', name: '越式鮮牛肉生河粉', icon: '🍜', tags: ['清爽高湯', '九層塔檸檬'], active: true }
  ],
  dessert: [
    { id: 'de_1', name: '黑糖珍珠鮮奶茶', icon: '🧋', tags: ['Q彈嚼勁', '手搖第一'], active: true },
    { id: 'de_2', name: '古早味綜合豆花粉圓', icon: '🥣', tags: ['滑嫩豆香', '糖水冰涼'], active: true },
    { id: 'de_3', name: '焦糖肉桂捲佐冰淇淋', icon: '🧁', tags: ['肉桂濃郁', '冷熱交織'], active: true },
    { id: 'de_4', name: '小山園濃抹茶戚風蛋糕', icon: '🍰', tags: ['微苦回甘', '蓬鬆綿密'], active: true },
    { id: 'de_5', name: '草莓卡士達法式可麗餅', icon: '🥞', tags: ['酸甜果香', '少女心噴發'], active: true },
    { id: 'de_6', name: '脆皮爆漿紅豆奶油餅', icon: '🥧', tags: ['現烤香氣', '外脆內餡爆'], active: true },
    { id: 'de_7', name: '義式手作濃醇霜淇淋', icon: '🍦', tags: ['絲滑細緻', '純濃乳香'], active: true },
    { id: 'de_8', name: '法式經典蘭姆可麗露', icon: '🍮', tags: ['天使之鈴', '焦香脆殼'], active: true }
  ],
  noodles: [
    { id: 'no_1', name: '私房紅燒半筋半肉牛肉麵', icon: '🍜', tags: ['酸菜必加', '牛骨熬製'], active: true },
    { id: 'no_2', name: '博多濃醇豚骨叉燒拉麵', icon: '🍜', tags: ['細麵偏硬', '蒜泥滿滿'], active: true },
    { id: 'no_3', name: '沙茶海鮮鍋燒意麵', icon: '🍲', tags: ['意麵吸汁', '鮮蝦蛤蜊'], active: true },
    { id: 'no_4', name: '四川椒麻老北京炸醬麵', icon: '🥢', tags: ['黃瓜爽脆', '肉醬香濃'], active: true },
    { id: 'no_5', name: '胡麻雞絲涼麵加辣', icon: '🥗', tags: ['夏日救星', '香濃芝麻'], active: true },
    { id: 'no_6', name: '蒜香白酒蛤蜊義大利麵', icon: '🍝', tags: ['鮮味滿溢', '橄欖油清炒'], active: true },
    { id: 'no_7', name: '讚岐豆皮溫玉烏龍麵', icon: '🍜', tags: ['Q彈有嚼勁', '柴魚清湯'], active: true },
    { id: 'no_8', name: '重慶麻辣酸辣紅薯粉', icon: '🌶️', tags: ['酸辣爽口', '酥炸黃豆'], active: true }
  ],
  late_night: [
    { id: 'ln_1', name: '特酥鹽酥雞配九層塔', icon: '🍗', tags: ['甜不辣必點', '炸蒜頭'], active: true },
    { id: 'ln_2', name: '熱騰騰清粥小菜', icon: '🥣', tags: ['暖胃解酒', '肉鬆豆乳'], active: true },
    { id: 'ln_3', name: '港式XO醬炒公仔麵', icon: '🥡', tags: ['鑊氣四溢', '深夜重口味'], active: true },
    { id: 'ln_4', name: '炭火炭烤串燒拼盤', icon: '🍢', tags: ['特調醬汁', '七味唐辛子'], active: true },
    { id: 'ln_5', name: '柴魚高湯日式關東煮', icon: '🍢', tags: ['蘿蔔吸飽湯', '甜辣沾醬'], active: true },
    { id: 'ln_6', name: '脆皮現炸臭豆腐配泡菜', icon: '🥢', tags: ['外酥內多汁', '蒜蓉醬'], active: true },
    { id: 'ln_7', name: '辛拉麵加蛋加雙倍起司', icon: '🍜', tags: ['深夜罪惡', '濃郁湯頭'], active: true },
    { id: 'ln_8', name: '冰豆漿配現蒸小籠湯包', icon: '🥟', tags: ['湯汁噴發', '薑絲黑醋'], active: true }
  ]
};

function getConnectionString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

function normalizeTags(rawTags) {
  const arr = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === 'string'
      ? rawTags.split(/[,，]/)
      : [];
  const cleaned = arr
    .map((t) => String(t).trim().slice(0, 15))
    .filter(Boolean)
    .slice(0, 5);
  return cleaned.length > 0 ? cleaned : ['自訂美食'];
}

function mapRow(row) {
  let tags = [];
  if (Array.isArray(row.tags)) {
    tags = row.tags;
  } else if (typeof row.tags === 'string') {
    try {
      const parsed = JSON.parse(row.tags);
      tags = Array.isArray(parsed) ? parsed : [];
    } catch {
      tags = [];
    }
  }
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    icon: row.icon || '🍽️',
    tags,
    active: Boolean(row.active),
    updatedAt: row.updated_at
  };
}

function groupByCategory(rows) {
  const grouped = {};
  for (const catId of CATEGORY_IDS) {
    grouped[catId] = [];
  }
  for (const row of rows) {
    const item = mapRow(row);
    if (!grouped[item.categoryId]) grouped[item.categoryId] = [];
    grouped[item.categoryId].push(item);
  }
  return grouped;
}

async function seedCategoryItems(sql, catId) {
  const defaults = DEFAULT_FOOD_ITEMS[catId] || [];
  for (const item of defaults) {
    await sql`
      INSERT INTO food_items (id, category_id, name, icon, tags, active)
      VALUES (${item.id}, ${catId}, ${item.name}, ${item.icon}, ${JSON.stringify(item.tags)}::jsonb, ${item.active})
      ON CONFLICT (id) DO NOTHING
    `;
  }
}

async function ensureInitialized(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS food_app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS food_items (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT '🍽️',
      tags JSONB NOT NULL DEFAULT '["自訂美食"]'::jsonb,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // 只在資料庫初次建立時寫入預設菜單，之後即使使用者清空也不會自動重設
  const seededFlag = await sql`
    INSERT INTO food_app_meta (key, value)
    VALUES ('seeded_v1', 'true')
    ON CONFLICT (key) DO NOTHING
    RETURNING key
  `;

  if (seededFlag.length > 0) {
    for (const catId of CATEGORY_IDS) {
      await seedCategoryItems(sql, catId);
    }
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const connectionString = getConnectionString();
  if (!connectionString) {
    return res.status(503).json({
      error: '尚未設定雲端資料庫連線（DATABASE_URL）。請在 Vercel Storage 連接 Neon Postgres 並重新部署。'
    });
  }

  const sql = neon(connectionString);

  try {
    await ensureInitialized(sql);

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, category_id, name, icon, tags, active, updated_at
        FROM food_items
        ORDER BY created_at ASC, id ASC
      `;
      return res.status(200).json({
        storage: 'neon-postgres',
        itemsByCategory: groupByCategory(rows)
      });
    }

    if (req.method === 'POST') {
      const body = parseBody(req);

      if (body.action === 'toggle-category') {
        const categoryId = String(body.categoryId || '');
        if (!CATEGORY_IDS.includes(categoryId)) {
          return res.status(400).json({ error: '分類不存在。' });
        }
        const active = Boolean(body.active);
        await sql`
          UPDATE food_items
          SET active = ${active}, updated_at = NOW()
          WHERE category_id = ${categoryId}
        `;
        const rows = await sql`
          SELECT id, category_id, name, icon, tags, active, updated_at
          FROM food_items
          ORDER BY created_at ASC, id ASC
        `;
        return res.status(200).json({
          storage: 'neon-postgres',
          itemsByCategory: groupByCategory(rows)
        });
      }

      if (body.action === 'reset-category') {
        const categoryId = String(body.categoryId || '');
        if (!CATEGORY_IDS.includes(categoryId)) {
          return res.status(400).json({ error: '分類不存在。' });
        }
        await sql`DELETE FROM food_items WHERE category_id = ${categoryId}`;
        await seedCategoryItems(sql, categoryId);
        const rows = await sql`
          SELECT id, category_id, name, icon, tags, active, updated_at
          FROM food_items
          ORDER BY created_at ASC, id ASC
        `;
        return res.status(200).json({
          storage: 'neon-postgres',
          itemsByCategory: groupByCategory(rows)
        });
      }

      if (body.action === 'reset-all') {
        await sql`DELETE FROM food_items`;
        for (const catId of CATEGORY_IDS) {
          await seedCategoryItems(sql, catId);
        }
        const rows = await sql`
          SELECT id, category_id, name, icon, tags, active, updated_at
          FROM food_items
          ORDER BY created_at ASC, id ASC
        `;
        return res.status(200).json({
          storage: 'neon-postgres',
          itemsByCategory: groupByCategory(rows)
        });
      }

      const categoryId = String(body.categoryId || '');
      const name = String(body.name || '').trim().slice(0, 40);
      const icon = String(body.icon || '').trim().slice(0, 8) || '🍽️';
      const tags = normalizeTags(body.tags);

      if (!CATEGORY_IDS.includes(categoryId)) {
        return res.status(400).json({ error: '請選擇有效的分類。' });
      }
      if (!name) {
        return res.status(400).json({ error: '請輸入美食或店家名稱。' });
      }

      const id = `custom_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      const inserted = await sql`
        INSERT INTO food_items (id, category_id, name, icon, tags, active)
        VALUES (${id}, ${categoryId}, ${name}, ${icon}, ${JSON.stringify(tags)}::jsonb, TRUE)
        RETURNING id, category_id, name, icon, tags, active, updated_at
      `;

      return res.status(201).json({
        storage: 'neon-postgres',
        item: mapRow(inserted[0])
      });
    }

    if (req.method === 'PATCH') {
      const body = parseBody(req);
      const id = String(body.id || '').trim();
      if (!id) {
        return res.status(400).json({ error: '缺少項目 id。' });
      }

      const existing = await sql`
        SELECT id, category_id, name, icon, tags, active, updated_at
        FROM food_items
        WHERE id = ${id}
      `;
      if (existing.length === 0) {
        return res.status(404).json({ error: '找不到這筆美食資料，可能已被其他裝置刪除。請重新整理。' });
      }

      const current = mapRow(existing[0]);
      const nextCategoryId = body.categoryId !== undefined ? String(body.categoryId) : current.categoryId;
      if (!CATEGORY_IDS.includes(nextCategoryId)) {
        return res.status(400).json({ error: '分類不存在。' });
      }

      const nextName = body.name !== undefined ? String(body.name).trim().slice(0, 40) : current.name;
      if (!nextName) {
        return res.status(400).json({ error: '美食名稱不能為空白。' });
      }

      const nextIcon = body.icon !== undefined ? (String(body.icon).trim().slice(0, 8) || '🍽️') : current.icon;
      const nextTags = body.tags !== undefined ? normalizeTags(body.tags) : current.tags;
      const nextActive = body.active !== undefined ? Boolean(body.active) : current.active;

      const updated = await sql`
        UPDATE food_items
        SET category_id = ${nextCategoryId},
            name = ${nextName},
            icon = ${nextIcon},
            tags = ${JSON.stringify(nextTags)}::jsonb,
            active = ${nextActive},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, category_id, name, icon, tags, active, updated_at
      `;

      return res.status(200).json({
        storage: 'neon-postgres',
        item: mapRow(updated[0])
      });
    }

    if (req.method === 'DELETE') {
      const body = parseBody(req);
      const id = String(req.query?.id || body.id || '').trim();
      if (!id) {
        return res.status(400).json({ error: '缺少要刪除的項目 id。' });
      }

      const deleted = await sql`
        DELETE FROM food_items
        WHERE id = ${id}
        RETURNING id
      `;
      if (deleted.length === 0) {
        return res.status(404).json({ error: '找不到這筆美食資料，可能已被其他裝置刪除。請重新整理。' });
      }

      return res.status(200).json({
        storage: 'neon-postgres',
        deletedId: deleted[0].id
      });
    }

    res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
    return res.status(405).json({ error: '不支援的請求方法。' });
  } catch (err) {
    console.error('[/api/foods] Database error:', err);
    return res.status(500).json({
      error: '雲端資料庫讀寫失敗，請確認連線狀態後再試一次。'
    });
  }
}
