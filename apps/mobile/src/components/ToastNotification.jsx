import React from "react";
import { Toast } from "heroui-native";

/**
 * Styled Toast component that ensures description text is visible
 *
 * Usage:
 * toast.show({
 *   component: (props) => (
 *     <ToastNotification
 *       variant="success"
 *       title="Success"
 *       description="Your action was completed"
 *       {...props}
 *     />
 *   ),
 * });
 */
export default function ToastNotification({
  variant = "default",
  title,
  description,
  ...props
}) {
  const getTextColor = () => {
    switch (variant) {
      case "success":
        return "#16A34A"; // green-600
      case "danger":
        return "#DC2626"; // red-600
      case "warning":
        return "#D97706"; // amber-600
      default:
        return "#374151"; // gray-700
    }
  };

  return (
    <Toast variant={variant} {...props}>
      {title && (
        <Toast.Title style={{ color: getTextColor() }}>
          {title}
        </Toast.Title>
      )}
      {description && (
        <Toast.Description style={{ color: "#6B7280", marginTop: 2 }}>
          {description}
        </Toast.Description>
      )}
    </Toast>
  );
}
