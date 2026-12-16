"use client";

import { Provider } from "react-redux";
import { useEffect } from "react";
import { store } from "./store";
import { useGetCurrentUserQuery } from "@/features/auth/authApi";
import {
  setCredentials,
  clearCredentials,
  setHydrated,
} from "@/features/auth/authSlice";

function AuthHydrator({ children }) {
  // The session lives in httpOnly cookies, so JS cannot see whether it exists.
  // Ask the server who the user is; a 401 means "not signed in".
  const { data, error, isLoading, isFetching } = useGetCurrentUserQuery(
    undefined,
    {
      pollingInterval: 0,
    }
  );

  useEffect(() => {
    // Older builds kept a token and user in localStorage. Remove them so no
    // credential remains readable by scripts.
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  }, []);

  useEffect(() => {
    if (isLoading || isFetching) {
      return;
    }

    if (error || !data?.data) {
      store.dispatch(clearCredentials());
      store.dispatch(setHydrated());
      return;
    }

    store.dispatch(setCredentials({ user: data.data }));
  }, [data, error, isLoading, isFetching]);

  return children;
}

export default function ProviderWrapper({ children }) {
  return (
    <Provider store={store}>
      <AuthHydrator>{children}</AuthHydrator>
    </Provider>
  );
}
