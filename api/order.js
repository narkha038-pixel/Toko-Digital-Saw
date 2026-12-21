import { createClient } from '@supabase/supabase-js';
import QRCode from 'qrcode';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
const STATIC_QRIS = process.env.STATIC_QRIS;

function crc16(str) {
  let crc = 0xFFFF;
  for (let c = 0; c < str.length; c++) {
    crc ^= str.charCodeAt(c) << 8;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
    }
  }
  return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
}

async function generateDynamicQRIS(nominal) {
  let qris = STATIC_QRIS.slice(0, -4).replace('010211', '010212');
  const nominalStr = nominal.toString();
  const tag54 = '54' + nominalStr.length.toString().padStart(2, '0') + nominalStr;
  const parts = qris.split('5802ID');
  const rawNewQris = parts[0] + tag54 + '5802ID' + parts[1];
  return await QRCode.toDataURL(rawNewQris + crc16(rawNewQris));
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const { data } = await supabase.from('products').select('*').eq('is_active', true);
    return res.status(200).json(data || []);
  }

  if (req.method === 'POST') {
    const { code, target_id, whatsapp_buyer } = req.body;
    const { data: prod } = await supabase.from('products').select('*').eq('code', code).single();
    if (!prod) return res.status(404).json({ error: 'Produk tidak ditemukan' });

    const uniqueCode = 0;
    const totalPay = prod.price + uniqueCode;
    const invoiceId = 'INV-' + Date.now().toString().slice(-6);

    await supabase.from('orders').insert([{
      invoice_id: invoiceId,
      product_code: code,
      target_id,
      whatsapp_buyer,
      total_pay: totalPay
    }]);
const sisaStok = (prod.stock || 1) - 1;
await supabase.from('products').update({
  stock: sisaStok,
  is_active: sisaStok > 0
}).eq('code', code);
    const qrDataUrl = await generateDynamicQRIS(totalPay);
    return res.status(200).json({ invoiceId, productName: prod.name, totalPay, qrDataUrl });
  }
}
