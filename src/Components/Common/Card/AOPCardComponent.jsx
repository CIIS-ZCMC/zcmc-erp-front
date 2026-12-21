import PropTypes from "prop-types";
import {
  Box,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Link,
  Stack,
  Typography,
} from "@mui/joy";
import moment from "moment";
import CardInfoDisplay from "./CardInfoDisplay";
import BoxComponent from "./BoxComponent";
import { getStatusColorScheme } from "../../../Utils/ColorScheme";
import ChipComponent from "../ChipComponent";
import { ExternalLink, MapPin } from "lucide-react";
import { formatPeso } from "@Utils/FormatPeso";
import { CloudDownloadOutlined } from "@mui/icons-material";
import { toCapitalize } from "../../../Utils/Typography";

AOPCardComponent.propTypes = {
  year: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  variant: PropTypes.string,
  status: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  statusLabel: PropTypes.string,
  area_code: PropTypes.string,
  date_requested: PropTypes.string,
  date_returned: PropTypes.string,
  date_approved: PropTypes.string,
  leftClick: PropTypes.func,
  rightClick: PropTypes.func,
  handlePrint: PropTypes.func,
  total_cost: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  isTimelineLoading: PropTypes.bool,
  isDispensing: PropTypes.bool,
};

function AOPCardComponent({
  year = new Date().getFullYear()?.toString(),
  variant = "outlined",
  status = "Pending",
  statusLabel,
  area_code = "OMCC",
  date_requested,
  date_returned,
  date_approved,
  leftClick,
  rightClick,
  handlePrint,
  total_cost,
  isTimelineLoading = false,
  isDispensing = false,
}) {
  const linkStyles = {
    color: "primary.700",
    fontSize: 12.5,
    fontWeight: 500,
    gap: 0.5,
    display: "inline-flex",
    alignItems: "center",
    textDecoration: "none",
    "&:hover": {
      textDecoration: "underline",
      color: "primary.800",
    },
  };

  return (
    <Card
      variant={variant}
      sx={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        bgcolor: "white",
        border: "1px solid #E5E7EB",
        borderRadius: "10px",
        p: 2,
        boxShadow: "xs",
        transition: "0.2s",
        "&:hover": {
          boxShadow: "sm",
          borderColor: "neutral.300",
        },
      }}
    >
      <CardContent sx={{ p: 0.25 }}>
        {/* TOP ROW: Office Name (+ optional Dispensing Unit pill) & Status Badge */}
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
          spacing={1.5}
          mb={1.5}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            sx={{ flex: 1, minWidth: 0 }}
          >
            <Typography
              level="title-md"
              fontWeight={700}
              sx={{ color: "primary.700", lineHeight: 1.3 }}
            >
              {area_code}
            </Typography>
            {isDispensing && (
              <Box
                sx={{
                  px: 1,
                  py: 0.2,
                  borderRadius: "999px",
                  border: "1px solid",
                  borderColor: "primary.300",
                  color: "primary.700",
                  fontSize: "11px",
                  fontWeight: 600,
                }}
              >
                Dispensing Unit
              </Box>
            )}
          </Stack>

          <ChipComponent
            status={statusLabel?.toLowerCase()}
            variant="soft"
            label={
              statusLabel?.toLowerCase() === "approved"
                ? toCapitalize(statusLabel)
                : statusLabel
            }
            color={getStatusColorScheme((statusLabel || "").toLowerCase())}
          />
        </Stack>

        {/* MIDDLE ROW: Submitted on / Total Cost / Date Approved or Date Returned */}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} mb={1.5}>
          <BoxComponent
            bgColor="#F8FAFC"
            p={1.25}
            flex={1}
            borderColor="#EEF2F6"
          >
            <CardInfoDisplay
              label="Submitted on"
              value={
                date_requested
                  ? moment(date_requested).format("MMMM D, YYYY")
                  : "-"
              }
            />
          </BoxComponent>

          <BoxComponent
            bgColor="#F8FAFC"
            p={1.25}
            flex={1}
            borderColor="#EEF2F6"
          >
            <CardInfoDisplay
              label="Total Cost"
              value={
                total_cost !== undefined && total_cost !== null
                  ? formatPeso(total_cost)
                  : "₱0.00"
              }
            />
          </BoxComponent>

          {date_approved && (
            <BoxComponent
              bgColor="#F8FAFC"
              p={1.25}
              flex={1}
              borderColor="#EEF2F6"
            >
              <CardInfoDisplay
                label="Date Approved"
                value={moment(date_approved).format("MMMM D, YYYY")}
              />
            </BoxComponent>
          )}

          {date_returned && !date_approved && (
            <BoxComponent
              bgColor="#F8FAFC"
              p={1.25}
              flex={1}
              borderColor="#EEF2F6"
            >
              <CardInfoDisplay
                label="Date Returned"
                value={
                  <Typography color="danger" fontWeight={600} level="body-xs">
                    {moment(date_returned).format("MMMM D, YYYY")}
                  </Typography>
                }
              />
            </BoxComponent>
          )}
        </Stack>

        <Divider sx={{ mb: 1.25, borderColor: "#F1F5F9" }} />

        {/* BOTTOM ROW: Open request, Print as (.XLS), View approval timeline */}
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={1}
        >
          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
            <Link component="button" sx={linkStyles} onClick={leftClick}>
              Open request <ExternalLink size={14} />
            </Link>

            {handlePrint && (
              <Link component="button" sx={linkStyles} onClick={handlePrint}>
                Print as (.XLS) <CloudDownloadOutlined sx={{ fontSize: 15 }} />
              </Link>
            )}
          </Stack>

          <Link component="button" sx={linkStyles} onClick={rightClick}>
            View approval timeline{" "}
            {isTimelineLoading ? (
              <CircularProgress size="sm" sx={{ "--CircularProgress-size": "14px" }} />
            ) : (
              <MapPin size={14} />
            )}
          </Link>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default AOPCardComponent;
