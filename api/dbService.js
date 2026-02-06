const supabase = require('./supabaseClient');

/**
 * Database Service Abstraction
 * This service handles all database operations using Supabase.
 * It provides a clean API for the rest of the application.
 */
class DbService {
    // --- Products (Inventory) ---
    async getProducts() {
        const { data, error } = await supabase
            .from('products')
            .select('*, categories(name)');
        if (error) throw error;
        return data;
    }

    async getProductById(id) {
        const { data, error } = await supabase
            .from('products')
            .select('*, categories(name)')
            .eq('id', id)
            .single();
        if (error) throw error;
        return data;
    }

    async getProductByBarcode(barcode) {
        const { data, error } = await supabase
            .from('products')
            .select('*, categories(name)')
            .eq('barcode', barcode)
            .single();
        if (error) throw error;
        return data;
    }

    async upsertProduct(product) {
        const { data, error } = await supabase
            .from('products')
            .upsert(product)
            .select();
        if (error) throw error;
        return data;
    }

    async deleteProduct(id) {
        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }

    async decrementStock(productId, quantity) {
        const { data: product, error: fetchError } = await supabase
            .from('products')
            .select('quantity')
            .eq('id', productId)
            .single();
        
        if (fetchError) throw fetchError;
        
        const newQuantity = (product.quantity || 0) - quantity;
        const { error: updateError } = await supabase
            .from('products')
            .update({ quantity: newQuantity })
            .eq('id', productId);
            
        if (updateError) throw updateError;
        return true;
    }

    // --- Categories ---
    async getCategories() {
        const { data, error } = await supabase.from('categories').select('*');
        if (error) throw error;
        return data;
    }

    async createCategory(category) {
        const { data, error } = await supabase
            .from('categories')
            .insert(category)
            .select();
        if (error) throw error;
        return data;
    }

    async updateCategory(id, category) {
        const { data, error } = await supabase
            .from('categories')
            .update(category)
            .eq('id', id)
            .select();
        if (error) throw error;
        return data;
    }

    async deleteCategory(id) {
        const { error } = await supabase
            .from('categories')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }

    // --- Users ---
    async getUserByUsername(username) {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', username)
            .single();
        if (error && error.code !== 'PGRST116') throw error; // PGRST116 is 'no rows returned'
        return data;
    }

    async updateUserStatus(id, status) {
        const { error } = await supabase
            .from('users')
            .update({ status })
            .eq('id', id);
        if (error) throw error;
        return true;
    }

    // --- Customers ---
    async getCustomers() {
        const { data, error } = await supabase.from('customers').select('*');
        if (error) throw error;
        return data;
    }

    async getCustomerById(id) {
        const { data, error } = await supabase
            .from('customers')
            .select('*')
            .eq('id', id)
            .single();
        if (error && error.code !== 'PGRST116') throw error;
        return data;
    }

    async createCustomer(customer) {
        const { data, error } = await supabase
            .from('customers')
            .insert(customer)
            .select();
        if (error) throw error;
        return data;
    }

    async updateCustomer(id, customer) {
        const { data, error } = await supabase
            .from('customers')
            .update(customer)
            .eq('id', id)
            .select();
        if (error) throw error;
        return data;
    }

    async deleteCustomer(id) {
        const { error } = await supabase
            .from('customers')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }

    // --- Transactions ---
    async createTransaction(transaction) {
        const { data, error } = await supabase
            .from('transactions')
            .insert(transaction)
            .select();
        if (error) throw error;
        return data;
    }

    async getTransactions(filters = {}) {
        let query = supabase.from('transactions').select('*, customers(name), users(username)');
        
        if (filters.startDate && filters.endDate) {
            query = query.gte('date', filters.startDate).lte('date', filters.endDate);
        }
        if (filters.status !== undefined) {
            query = query.eq('status', filters.status);
        }
        if (filters.user_id) {
            query = query.eq('user_id', filters.user_id);
        }
        if (filters.till) {
            query = query.eq('till', filters.till);
        }
        
        const { data, error } = await query;
        if (error) throw error;
        return data;
    }

    async getTransactionById(id) {
        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('id', id)
            .single();
        if (error && error.code !== 'PGRST116') throw error;
        return data;
    }

    async getOnHoldTransactions() {
        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .neq('ref_number', '')
            .eq('status', 0);
        if (error) throw error;
        return data;
    }

    async getCustomerOrders() {
        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .neq('customer_id', null)
            .eq('status', 0)
            .eq('ref_number', '');
        if (error) throw error;
        return data;
    }

    async updateTransaction(id, transaction) {
        const { data, error } = await supabase
            .from('transactions')
            .update(transaction)
            .eq('id', id)
            .select();
        if (error) throw error;
        return data;
    }

    async deleteTransaction(id) {
        const { error } = await supabase
            .from('transactions')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }

    // --- Settings ---
    async getSettings() {
        const { data, error } = await supabase
            .from('settings')
            .select('*')
            .eq('id', 1)
            .single();
        if (error) throw error;
        return data;
    }

    async updateSettings(settings) {
        const { data, error } = await supabase
            .from('settings')
            .update(settings)
            .eq('id', 1)
            .select();
        if (error) throw error;
        return data;
    }
}

module.exports = new DbService();
