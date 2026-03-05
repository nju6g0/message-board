import { useCallback } from "react";
import { useAppDispatch } from "@/lib/store/hooks";
import { addNotification } from "@/lib/store/slices/uiSlice";

export const useNotifications = () => {
  const dispatch = useAppDispatch();

  const showNotification = useCallback(
    (
      message: string,
      type: "success" | "error" | "warning" | "info" = "info",
      duration?: number,
    ) => {
      dispatch(
        addNotification({
          message,
          type,
          duration,
        }),
      );
    },
    [dispatch],
  );

  const showSuccess = useCallback(
    (message: string, duration?: number) => {
      showNotification(message, "success", duration);
    },
    [showNotification],
  );

  const showError = useCallback(
    (message: string, duration?: number) => {
      showNotification(message, "error", duration);
    },
    [showNotification],
  );

  const showWarning = useCallback(
    (message: string, duration?: number) => {
      showNotification(message, "warning", duration);
    },
    [showNotification],
  );

  const showInfo = useCallback(
    (message: string, duration?: number) => {
      showNotification(message, "info", duration);
    },
    [showNotification],
  );

  return {
    showNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  };
};
