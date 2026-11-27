import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { listStores, getActiveStoreId, setActiveStoreId, createStore, updateStore } from '../services/storeService'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [stores, setStores] = useState(() => listStores())
  const [activeId, setActiveId] = useState(() => {
    const id = getActiveStoreId()
    return listStores().some((s) => s.id === id) ? id : null
  })

  const activeStore = useMemo(() => stores.find((s) => s.id === activeId) || null, [stores, activeId])

  const create = useCallback((data) => {
    const store = createStore(data)
    setStores(listStores())
    setActiveStoreId(store.id)
    setActiveId(store.id)
    return store
  }, [])

  const update = useCallback((id, data) => {
    const store = updateStore(id, data)
    setStores(listStores())
    return store
  }, [])

  const select = useCallback((id) => {
    setActiveStoreId(id)
    setActiveId(id)
  }, [])

  const leave = useCallback(() => {
    setActiveStoreId(null)
    setActiveId(null)
  }, [])

  const value = useMemo(
    () => ({ stores, activeStore, create, update, select, leave }),
    [stores, activeStore, create, update, select, leave],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}