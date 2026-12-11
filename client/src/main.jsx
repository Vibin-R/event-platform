import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Navigate, RouterProvider, createBrowserRouter } from "react-router-dom";
import { AppLayout } from "./components/Layout.jsx";
import { Button, EmptyState, FeedbackProvider, Spinner } from "./components/ui.jsx";
import "./index.css";
import { AuthProvider, useAuth } from "./lib/auth.jsx";
import { Admin } from "./pages/Admin.jsx";
import { Login, Signup } from "./pages/Auth.jsx";
import { Dashboard } from "./pages/Dashboard.jsx";
import { EditEvent, NewEvent } from "./pages/editor/Editor.jsx";
import { Events } from "./pages/Events.jsx";
import { Home } from "./pages/Home.jsx";
import { ManageEvent } from "./pages/manage/ManageEvent.jsx";
import { Confirmation, Preview, PublicEvent } from "./pages/Public.jsx";

function RequireLogin({ children }) {
  const { organization, loading } = useAuth();
  if (loading) return <Spinner />;
  return organization ? children : <Navigate to="/login" replace />;
}

const router = createBrowserRouter([
  // Public
  { path: "/", element: <Home /> },
  { path: "/login", element: <Login /> },
  { path: "/signup", element: <Signup /> },
  { path: "/event/:slug", element: <PublicEvent /> },
  { path: "/registration/:registrationId", element: <Confirmation /> },
  // Organization area
  {
    element: <AppLayout />,
    children: [
      { path: "/dashboard", element: <Dashboard /> },
      { path: "/events", element: <Events /> },
      { path: "/events/new", element: <NewEvent /> },
      { path: "/events/:eventId", element: <ManageEvent /> },
      { path: "/events/:eventId/edit/:step", element: <EditEvent /> },
    ],
  },
  { path: "/events/:eventId/preview", element: <RequireLogin><Preview /></RequireLogin> },
  // Platform admin
  { path: "/admin", element: <Admin /> },
  {
    path: "*",
    element: (
      <div className="py-24">
        <EmptyState title="Page not found" action={<Button to="/">Go home</Button>} />
      </div>
    ),
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <FeedbackProvider>
        <RouterProvider router={router} />
      </FeedbackProvider>
    </AuthProvider>
  </StrictMode>,
);
