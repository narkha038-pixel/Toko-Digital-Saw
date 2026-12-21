import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
const ADMIN_PIN = process.env.ADMIN_PIN || '123456'; 

export default async function handler(req, res) {
  try {
    const { pin, action, product } = req.body || {};

    if (req.method === 'POST' && pin !== ADMIN_PIN) {
      return res.status(401).json({ error: 'PIN Admin salah!' });
    }

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('products')
        .select('*');
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST' && action === 'add') {
      const { error } = await supabase.from('products').insert([{
        code: product.code.trim(),
        name: product.name,
        price: Number(product.price),
        stock: Number(product.stock),
        is_active: Number(product.stock) > 0
      }]);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ message: 'Produk berhasil ditambahkan!' });
    }

    if (req.method === 'POST' && action === 'update') {
      const { error } = await supabase
        .from('products')
        .update({
          name: product.name,
          price: Number(product.price),
          stock: Number(product.stock),
          is_active: Number(product.stock) > 0
        })
        .eq('code', product.code);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ message: 'Produk berhasil diperbarui!' });
    }

    return res.status(405).json({ error: 'Method tidak diizinkan' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
