import { supabase } from './client';
import { fromCache, toCache, bustCache } from './cache';
import { readCollection, writeCollection, genId, nowISO } from './localStore';
import type { ProductPackage } from './types';

const COLLECTION = 'packages';

export const packageService = {
  async getPackages(storeId: number): Promise<ProductPackage[]> {
    const cacheKey = `packages_${storeId}`;
    const cached = fromCache<ProductPackage[]>(cacheKey);
    if (cached) return cached;

    if (supabase) {
      const { data, error } = await supabase
        .from('product_packages').select('*').eq('store_id', storeId)
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Supabase getPackages error, falling back to LocalStorage', error);
      } else if (data) {
        const result = data.map(d => ({ ...d, store_id: Number(d.store_id), items: d.items || [] })) as ProductPackage[];
        toCache(cacheKey, result);
        return result;
      }
    }

    const result = readCollection<ProductPackage>(COLLECTION).filter(p => p.store_id === storeId);
    toCache(cacheKey, result);
    return result;
  },

  async addPackage(input: Omit<ProductPackage, 'id' | 'created_at' | 'store_id'>, storeId: number): Promise<ProductPackage> {
    const pkg: ProductPackage = { ...input, id: genId('pkg'), store_id: storeId, created_at: nowISO() };
    if (supabase) {
      const { data, error } = await supabase
        .from('product_packages').insert([{ ...input, store_id: storeId }]).select().single();
      if (error) throw new Error(error.message);
      bustCache(`packages_${storeId}`);
      return { ...data, store_id: Number(data.store_id) } as ProductPackage;
    }
    const items = readCollection<ProductPackage>(COLLECTION);
    items.push(pkg);
    writeCollection(COLLECTION, items);
    bustCache(`packages_${storeId}`);
    return pkg;
  },

  async updatePackage(id: string, updates: Partial<Omit<ProductPackage, 'id' | 'store_id'>>, storeId: number): Promise<void> {
    if (supabase) {
      const { error } = await supabase.from('product_packages').update(updates).eq('id', id).eq('store_id', storeId);
      if (error) throw new Error(error.message);
      bustCache(`packages_${storeId}`);
      return;
    }
    const items = readCollection<ProductPackage>(COLLECTION).map(p =>
      p.id === id && p.store_id === storeId ? { ...p, ...updates } : p
    );
    writeCollection(COLLECTION, items);
    bustCache(`packages_${storeId}`);
  },

  async deletePackage(id: string, storeId: number): Promise<void> {
    if (supabase) {
      const { error } = await supabase.from('product_packages').delete().eq('id', id).eq('store_id', storeId);
      if (error) throw new Error(error.message);
      bustCache(`packages_${storeId}`);
      return;
    }
    writeCollection(COLLECTION, readCollection<ProductPackage>(COLLECTION).filter(p => !(p.id === id && p.store_id === storeId)));
    bustCache(`packages_${storeId}`);
  },
};
