import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import * as tripsService from "../services/tripsService";
import * as categoriesService from "../services/categoriesService";
import * as savedItemsService from "../services/savedItemsService";
import * as shoppingListService from "../services/shoppingListService";
import * as budgetService from "../services/budgetService";
import type { Budget, Category, SavedItem, ShoppingList, ShoppingTrip } from "../types";

// Single source of truth for all of the signed-in user's shopping data.
// Every page (Dashboard, History, Details, Reports) reads trips from this
// context instead of querying Firestore independently, so totals shown
// across the app can never drift apart from one another (requirement:
// dashboard/history/reports/details must always agree).
interface DataContextValue {
  trips: ShoppingTrip[];
  categories: Category[];
  savedItems: SavedItem[];
  shoppingLists: ShoppingList[];
  currentBudget: Budget | null;
  loading: boolean;
  refreshAll: () => Promise<void>;
  refreshTrips: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshSavedItems: () => Promise<void>;
  refreshShoppingLists: () => Promise<void>;
  refreshBudget: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [trips, setTrips] = useState<ShoppingTrip[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>([]);
  const [currentBudget, setCurrentBudget] = useState<Budget | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshTrips = useCallback(async () => {
    if (!user) return;
    setTrips(await tripsService.listTrips(user.uid));
  }, [user]);

  const refreshCategories = useCallback(async () => {
    if (!user) return;
    setCategories(await categoriesService.listCategories(user.uid));
  }, [user]);

  const refreshSavedItems = useCallback(async () => {
    if (!user) return;
    setSavedItems(await savedItemsService.listSavedItems(user.uid));
  }, [user]);

  const refreshShoppingLists = useCallback(async () => {
    if (!user) return;
    setShoppingLists(await shoppingListService.listShoppingLists(user.uid));
  }, [user]);

  const refreshBudget = useCallback(async () => {
    if (!user) return;
    const now = new Date();
    setCurrentBudget(await budgetService.getBudget(user.uid, now.getFullYear(), now.getMonth() + 1));
  }, [user]);

  const refreshAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      await Promise.all([
        refreshTrips(),
        refreshCategories(),
        refreshSavedItems(),
        refreshShoppingLists(),
        refreshBudget(),
      ]);
    } finally {
      setLoading(false);
    }
  }, [user, refreshTrips, refreshCategories, refreshSavedItems, refreshShoppingLists, refreshBudget]);

  useEffect(() => {
    if (user) {
      refreshAll();
    } else {
      setTrips([]);
      setCategories([]);
      setSavedItems([]);
      setShoppingLists([]);
      setCurrentBudget(null);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const value = useMemo(
    () => ({
      trips,
      categories,
      savedItems,
      shoppingLists,
      currentBudget,
      loading,
      refreshAll,
      refreshTrips,
      refreshCategories,
      refreshSavedItems,
      refreshShoppingLists,
      refreshBudget,
    }),
    [trips, categories, savedItems, shoppingLists, currentBudget, loading, refreshAll, refreshTrips, refreshCategories, refreshSavedItems, refreshShoppingLists, refreshBudget]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useShoppingData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useShoppingData must be used within DataProvider");
  return ctx;
}
