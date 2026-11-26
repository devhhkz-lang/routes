import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { AuthProvider } from "./context/AuthContext";
import { store } from "./store/store";
import App from "./App";
import "./styles/style.css";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <BrowserRouter>
      <AuthProvider><App /></AuthProvider>
    </BrowserRouter>
  </Provider>
);
