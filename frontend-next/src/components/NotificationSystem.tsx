"use client";

import { useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/lib/store/hooks";
import { selectNotifications } from "@/lib/store/selectors";
import { removeNotification } from "@/lib/store/slices/uiSlice";
import { CheckCircle, XCircle, AlertCircle, Info, X } from "lucide-react";

const NotificationSystem = () => {
  const dispatch = useAppDispatch();
  const notifications = useAppSelector(selectNotifications);

  useEffect(() => {
    // Auto remove notifications after duration (default 5 seconds)
    const timers: { [key: string]: NodeJS.Timeout } = {};

    notifications.forEach((notification) => {
      // Use notification duration if specified, otherwise default to 5 seconds
      const duration =
        notification.duration && notification.duration > 0
          ? notification.duration
          : 3000;

      timers[notification.id] = setTimeout(() => {
        dispatch(removeNotification(notification.id));
      }, duration);
    });

    // Cleanup function to clear all timers
    return () => {
      Object.values(timers).forEach((timer) => clearTimeout(timer));
    };
  }, [notifications, dispatch]);

  const getIcon = (type: string) => {
    switch (type) {
      case "success":
        return <CheckCircle className="w-5 h-5" />;
      case "error":
        return <XCircle className="w-5 h-5" />;
      case "warning":
        return <AlertCircle className="w-5 h-5" />;
      case "info":
      default:
        return <Info className="w-5 h-5" />;
    }
  };

  const getStyles = (type: string) => {
    switch (type) {
      case "success":
        return "bg-green-50 border-green-200 text-green-800";
      case "error":
        return "bg-red-50 border-red-200 text-red-800";
      case "warning":
        return "bg-yellow-50 border-yellow-200 text-yellow-800";
      case "info":
      default:
        return "bg-blue-50 border-blue-200 text-blue-800";
    }
  };

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`
            flex items-center gap-3 p-4 rounded-lg border shadow-lg
            min-w-[300px] max-w-[400px]
            animate-in slide-in-from-right-full duration-300
            ${getStyles(notification.type)}
          `}
        >
          <div className="flex-shrink-0">{getIcon(notification.type)}</div>
          <div className="flex-1">
            <p className="text-sm font-medium">{notification.message}</p>
          </div>
          <button
            onClick={() => dispatch(removeNotification(notification.id))}
            className="flex-shrink-0 hover:opacity-70 transition-opacity"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default NotificationSystem;
