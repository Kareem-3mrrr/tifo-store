const SUPABASE_URL = "https://nxuycbymczuawnsqygti.supabase.co";
const SUPABASE_KEY = "sb_publishable_Otua1PJMMJ91EjjY3v-tQQ_qaQtZBqj";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// جلب كل المنتجات المتوفرة
async function fetchProductsFromDB() {
    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .eq('in_stock', true)
        .order('id', { ascending: false });

    if (error) {
        console.error('خطأ في جلب المنتجات:', error);
        return [];
    }
    return data;
}

// جلب منتج واحد بالـ ID
async function fetchProductById(id) {
    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        console.error('خطأ في جلب المنتج:', error);
        return null;
    }
    return data;
}

// حفظ طلب جديد في جدول orders
async function saveOrderToDB(orderData) {
    const { data, error } = await supabaseClient
        .from('orders')
        .insert([orderData]);

    if (error) {
        console.error('خطأ في حفظ الطلب:', error);
        return { success: false, error };
    }
    return { success: true, data };
}