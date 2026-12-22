import { Outlet, useLocation } from "react-router-dom";
import {
  Avatar,
  Box,
  CircularProgress,
  Divider,
  Grid,
  Stack,
  Typography,
  useTheme,
} from "@mui/joy";
import Sidebar from "./Sidebar";
import useModalHook from "../Hooks/ModalHook";
import { Fragment, useEffect, useState } from "react";
import AlertDialogComponent from "../Components/Common/Dialog/AlertDialogComponent";
import useSidebarHook from "../Hooks/SidebarHook";
import { useMediaQuery } from "@mui/material";
import NotificationMain from "../Components/Notification/NotificationMain";
import SnackbarComponent from "../Components/Common/SnackbarComponent";
import useSnackbarHook from "../Hooks/SnackbarHook";
import { useAuth } from "../Store/AuthStore";
import { SSO_SIGNING_PATH } from "../Services/Config";
import { localStorageSetter } from "../Utils/LocalStorage";

function Layout() {
  const theme = useTheme();
  const color = theme.palette.custom;

  const { alertDialogState } = useModalHook();
  const { isOpen: snackbarIsOpen } = useSnackbarHook();
  const { user, isAuthenticated } = useAuth();
  const profile_url = user?.profile_url || null;

  const { isCollapsed, toggleSidebar, setCollapsed } = useSidebarHook();
  const isSmallScreen = useMediaQuery("(max-width:1500px)");

  useEffect(() => {
    setCollapsed(isSmallScreen);
  }, [isSmallScreen, setCollapsed]);

  const location = useLocation();

  useEffect(() => {
    // Skip SSO / auth routes
    if (location.pathname.includes(SSO_SIGNING_PATH)) return;

    localStorageSetter("path", location.pathname + location.search);
  }, [location.pathname, location.search]);

  // Don't render full layout if not authenticated yet
  if (!isAuthenticated) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }
  return (
    <Fragment>
      <Box
        sx={{
          display: "flex",
          width: "100%",
          minHeight: "100vh",
          boxSizing: "border-box",
          overflowX: "hidden",
          position: "relative",
        }}
      >
        {/* Notification */}
        <Box
          sx={{
            position: "absolute",
            top: 24,
            right: 24,
            zIndex: 100,
          }}
        >
          <Stack direction={"row"} spacing={1} alignItems={"center"}>
            <NotificationMain />
          </Stack>
        </Box>

        {/* Sidebar */}
        <Box
          sx={{
            width: {
              xs: 0,
              sm: isCollapsed ? "8.33%" : "33.33%",
              md: isCollapsed ? "7.66%" : "25%",
              lg: isCollapsed ? "6.80%" : "16.67%",
              xl: isCollapsed ? "5.77%" : "16.67%",
            },
            transition: "width 0.3s",
            position: "fixed",
            top: 0,
            left: 0,
            bottom: 0,
            maxHeight: "100vh",
            backgroundColor: color.main,
            zIndex: 200,
            overflow: "hidden",
          }}
        >
          <Sidebar />
        </Box>

        {/* Outlet is where the child routes will be rendered */}
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            boxSizing: "border-box",
            marginLeft: {
              xs: 0,
              sm: isCollapsed ? "8.33%" : "33.33%",
              md: isCollapsed ? "7.66%" : "25%",
              lg: isCollapsed ? "6.80%" : "16.67%",
              xl: isCollapsed ? "5.77%" : "16.67%",
            },
            transition: "margin-left 0.3s",
            backgroundColor: "#F5F5F4",
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            p: 3,
          }}
        >
          <Box sx={{ width: "100%", minWidth: 0, boxSizing: "border-box" }}>
            <Outlet />
          </Box>
        </Box>
      </Box>
      {/*  AlertDialog Modal for global display; isGlobal is true by default */}
      {alertDialogState.isGlobal && <AlertDialogComponent />}

      {snackbarIsOpen && <SnackbarComponent />}
    </Fragment>
  );
}

export default Layout;
