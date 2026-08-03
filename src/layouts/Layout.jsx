import { Outlet } from 'react-router-dom';
import SideNavBar from '../Components/Sidebar';
import Header from '../Components/Header';
import SearchModal from '../Pages/Search/SearchModal';

const Layout = () => {
  return (
    <div className="flex h-screen w-screen bg-surface overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 h-full bg-surface flex flex-col py-3 border-r border-outline-variant shadow-sm shrink-0">
        <SideNavBar />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        <Header />

        {/* Scrollable Page Content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-6">
          <div className="max-w-[1280px] mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Global Search Modal */}
      <SearchModal />
    </div>
  );
};

export default Layout;