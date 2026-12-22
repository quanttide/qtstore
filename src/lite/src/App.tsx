import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import TabBar from './components/TabBar'
import Board from './pages/Board'
import Mine from './pages/Mine'
import StoreDetail from './pages/StoreDetail'
import Stores from './pages/Stores'
import { ROUTE_PATHS } from './routes'
import './App.css'

// 路由表单独导出，便于测试直接渲染
export function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTE_PATHS.stores} element={<Stores />} />
      <Route path={ROUTE_PATHS.store} element={<StoreDetail />} />
      <Route path={ROUTE_PATHS.board} element={<Board />} />
      <Route path={ROUTE_PATHS.mine} element={<Mine />} />
      <Route path="*" element={<Navigate to={ROUTE_PATHS.stores} replace />} />
    </Routes>
  )
}

// 外壳：一屏一列，内容区在中间滚，底部三个页签
function App() {
  return (
    <BrowserRouter>
      <div className="liteApp">
        <main className="liteMain">
          <AppRoutes />
        </main>
        <TabBar />
      </div>
    </BrowserRouter>
  )
}

export default App
