import React, { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { CartProvider } from "./lib/CartContext";
import MainLayout from "./layouts/MainLayout";
import RouteFallback from "./components/RouteFallback";
import { IS_DE } from "./lib/site";

// Заглушка для сторінок, яких у цій збірці немає (маршрут на неї не веде).
const noPage = (): Promise<{ default: React.ComponentType }> => Promise.resolve({ default: () => null });

// Головна лишається в основному чанку: це точка входу, і окремий запит
// за нею лише додав би затримку до першого показу.
import Home from "./pages/Home";

// Решта маршрутів — окремими чанками. Найважливіше: адмінка (AdminPackages
// + AdminPricing) і калькулятор більше не їдуть відвідувачу головної.
const Dom = lazy(() => import("./pages/Dom"));
const Biznes = lazy(() => import("./pages/Biznes"));
const PompyCiepla = lazy(() => import("./pages/PompyCiepla"));
const Finansowanie = lazy(() => import("./pages/Finansowanie"));
const Kontakt = lazy(() => import("./pages/Kontakt"));
const ONas = lazy(() => import("./pages/ONas"));
const Anker = lazy(() => import("./pages/Anker"));
const AnkerProductDetails = lazy(() => import("./pages/AnkerProductDetails"));
const AnkerOrder = lazy(() => import("./pages/AnkerOrder"));
const Carport = lazy(() => import("./pages/Carport"));
const Propozycje = lazy(() => import("./pages/Propozycje"));
const PropozycjeDetails = lazy(() => import("./pages/PropozycjeDetails"));
const Polityka = lazy(IS_DE ? noPage : () => import("./pages/Polityka"));
const Cookies = lazy(() => import("./pages/Cookies"));
const DaniKompanii = lazy(IS_DE ? noPage : () => import("./pages/DaniKompanii"));
const CalculatorWizard = lazy(() => import("./pages/CalculatorWizard"));
const AdminPricing = lazy(IS_DE ? noPage : () => import("./pages/AdminPricing"));
const AdminUstawienia = lazy(IS_DE ? noPage : () => import("./pages/AdminUstawienia"));
const AdminPackages = lazy(IS_DE ? noPage : () => import("./pages/AdminPackages"));
const AdminLeads = lazy(IS_DE ? noPage : () => import("./pages/AdminLeads"));
// solimax.de: правові сторінки німецькою. Їх чанки є лише в DE-збірці,
// а адмінка й польські правові сторінки — лише в PL (тернарник із IS_DE
// Rollup згортає на збірці, тож import() іншого сайту не потрапляє в dist).
const Impressum = lazy(IS_DE ? () => import("./pages/de/Impressum") : noPage);
const Datenschutz = lazy(IS_DE ? () => import("./pages/de/Datenschutz") : noPage);
const Agb = lazy(IS_DE ? () => import("./pages/de/Agb") : noPage);
const Widerrufsbelehrung = lazy(IS_DE ? () => import("./pages/de/Widerrufsbelehrung") : noPage);
const VertragWiderrufen = lazy(IS_DE ? () => import("./pages/de/VertragWiderrufen") : noPage);

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const token = sessionStorage.getItem('admin_token');
  if (!token) return <Navigate to="/admin/packages" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <CartProvider>
      <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="dom" element={<Suspense fallback={<RouteFallback />}><Dom /></Suspense>} />
        <Route path="biznes" element={<Suspense fallback={<RouteFallback />}><Biznes /></Suspense>} />
        <Route path="pompy-ciepla" element={<Suspense fallback={<RouteFallback />}><PompyCiepla /></Suspense>} />
        <Route path="finansowanie" element={<Suspense fallback={<RouteFallback />}><Finansowanie /></Suspense>} />
        <Route path="kontakt" element={<Suspense fallback={<RouteFallback />}><Kontakt /></Suspense>} />
        <Route path="contact" element={<Suspense fallback={<RouteFallback />}><Kontakt /></Suspense>} />

        <Route path="o-nas" element={<Suspense fallback={<RouteFallback />}><ONas /></Suspense>} />
        <Route path="anker" element={IS_DE ? <Navigate to="/propozycje" replace /> : <Suspense fallback={<RouteFallback />}><Anker /></Suspense>} />
        <Route path="anker/:slug" element={IS_DE ? <Navigate to="/propozycje" replace /> : <Suspense fallback={<RouteFallback />}><AnkerProductDetails /></Suspense>} />
        <Route path="zamow" element={IS_DE ? <Navigate to="/propozycje" replace /> : <Suspense fallback={<RouteFallback />}><AnkerOrder /></Suspense>} />
        <Route path="carport" element={<Suspense fallback={<RouteFallback />}><Carport /></Suspense>} />
        <Route path="propozycje" element={<Suspense fallback={<RouteFallback />}><Propozycje /></Suspense>} />
        <Route path="propozycje/:slug" element={<Suspense fallback={<RouteFallback />}><PropozycjeDetails /></Suspense>} />

        {IS_DE ? (
          <>
            {/* solimax.de: Impressum замість «Dane firmy», Datenschutz замість польської політики. Адмінки немає. */}
            <Route path="impressum" element={<Suspense fallback={<RouteFallback />}><Impressum /></Suspense>} />
            <Route path="datenschutz" element={<Suspense fallback={<RouteFallback />}><Datenschutz /></Suspense>} />
            <Route path="agb" element={<Suspense fallback={<RouteFallback />}><Agb /></Suspense>} />
            <Route path="widerrufsbelehrung" element={<Suspense fallback={<RouteFallback />}><Widerrufsbelehrung /></Suspense>} />
            <Route path="vertrag-widerrufen" element={<Suspense fallback={<RouteFallback />}><VertragWiderrufen /></Suspense>} />
            <Route path="cookies" element={<Suspense fallback={<RouteFallback />}><Cookies /></Suspense>} />
            <Route path="polityka-konfidentsiinosti" element={<Navigate to="/datenschutz" replace />} />
            <Route path="dani-kompanii" element={<Navigate to="/impressum" replace />} />
            <Route path="calculator" element={<Suspense fallback={<RouteFallback />}><CalculatorWizard /></Suspense>} />
          </>
        ) : (
          <>
        <Route path="polityka-konfidentsiinosti" element={<Suspense fallback={<RouteFallback />}><Polityka /></Suspense>} />
        <Route path="cookies" element={<Suspense fallback={<RouteFallback />}><Cookies /></Suspense>} />
        <Route path="dani-kompanii" element={<Suspense fallback={<RouteFallback />}><DaniKompanii /></Suspense>} />

        <Route path="calculator" element={<Suspense fallback={<RouteFallback />}><CalculatorWizard /></Suspense>} />
        <Route path="admin" element={<RequireAdmin><Suspense fallback={<RouteFallback />}><AdminPricing /></Suspense></RequireAdmin>} />
        <Route path="admin/packages" element={<Suspense fallback={<RouteFallback />}><AdminPackages /></Suspense>} />
        <Route path="admin/leads" element={<RequireAdmin><Suspense fallback={<RouteFallback />}><AdminLeads /></Suspense></RequireAdmin>} />
        <Route path="admin/ustawienia" element={<RequireAdmin><Suspense fallback={<RouteFallback />}><AdminUstawienia /></Suspense></RequireAdmin>} />
          </>
        )}

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </CartProvider>
  );
}
