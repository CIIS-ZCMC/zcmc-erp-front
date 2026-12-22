import React from "react";
import { Box, Sheet, Stack, Typography } from "@mui/joy";
import { TodayOutlined } from "@mui/icons-material";
import { green, grey, red } from "@mui/material/colors";
import EditPPMPChip from "./EditPPMpChip";

const months = [
  { label: "Jan", key: "january" },
  { label: "Feb", key: "february" },
  { label: "Mar", key: "march" },
  { label: "Apr", key: "april" },
  { label: "May", key: "may" },
  { label: "Jun", key: "june" },
  { label: "Jul", key: "july" },
  { label: "Aug", key: "august" },
  { label: "Sep", key: "september" },
  { label: "Oct", key: "october" },
  { label: "Nov", key: "november" },
  { label: "Dec", key: "december" },
];

const defaultSchedule = months.reduce((acc, m) => {
  acc[m.key] = 0;
  return acc;
}, {});

export default function ProcurementSchedule({
  editing,
  value,
  onChange,
  handleEditToggle,
  row,
  targetQuantity,
}) {
  const schedule = value || defaultSchedule;

  const totalPlotted = React.useMemo(
    () =>
      months.reduce((sum, m) => sum + (Number(schedule[m.key]) || 0), 0),
    [schedule],
  );

  const resolvedTarget =
    targetQuantity !== undefined && targetQuantity !== null
      ? Number(targetQuantity) || 0
      : Number(row?.quantity) || 0;

  const totalColor =
    resolvedTarget > 0 && totalPlotted > resolvedTarget
      ? red[700]
      : resolvedTarget > 0 && totalPlotted === resolvedTarget
        ? green[700]
        : grey[900];

  const handleMonthChange = (key, raw) => {
    const numeric = raw.replace(/\D/g, "");
    const updated = {
      ...schedule,
      [key]: numeric === "" ? 0 : Number(numeric),
    };

    onChange?.(updated);
  };

  return (
    <>
      {/* Title */}
      <Stack mb={2} spacing={1}>
        <Stack direction="row" alignItems="center" gap={1}>
          <Typography
            level="title-md"
            startDecorator={<TodayOutlined color="success" />}
          >
            Procurement Schedule by Month
          </Typography>
          <EditPPMPChip
            rowId={row.id}
            editing={editing}
            handleEditToggle={handleEditToggle}
          />
        </Stack>

        <Typography level="body-sm">
          Distribution of procurement across the fiscal year
        </Typography>
      </Stack>

      <Sheet
        sx={{
          borderRadius: "sm",
          overflowX: "auto",
          overflowY: "hidden",
          border: `1px solid ${grey[200]}`,
        }}
      >
        {/* Header */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(12, minmax(65px, 1fr))", // Responsive columns
            backgroundColor: grey[100],
            borderBottom: `1px solid ${grey[200]}`,
            overflowX: "hidden", // Prevent horizontal scroll
          }}
        >
          {months.map((m) => (
            <Box
              key={m.key}
              sx={{
                py: 1.5,
                textAlign: "center",
                fontWeight: 600,
                borderRight: `1px solid ${grey[300]}`,
                minWidth: "80px", // Minimum width for each month
                "&:last-child": { borderRight: "none" },
              }}
            >
              {m.label}
            </Box>
          ))}
        </Box>

        {/* Values */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(12, minmax(65px, 1fr))",
            minWidth: 780,
          }}
        >
          {months.map((m) => {
            const val = schedule[m.key] ?? 0;

            return (
              <Box
                key={m.key}
                sx={{
                  py: 2,
                  textAlign: "center",
                  borderRight: `1px solid ${grey[300]}`,
                  "&:last-child": { borderRight: "none" },
                }}
              >
                {editing ? (
                  <input
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={val === 0 ? "" : val}
                    placeholder="0"
                    onChange={(e) => handleMonthChange(m.key, e.target.value)}
                    style={{
                      width: "100%",
                      height: "100%",
                      border: "none",
                      outline: "none",
                      background: "transparent",
                      textAlign: "center",
                      fontSize: 14,
                      fontWeight: 600,
                    }}
                  />
                ) : (
                  <Typography level="body-sm">{val || "-"}</Typography>
                )}
              </Box>
            );
          })}
        </Box>
      </Sheet>

      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mt={1.5}
      >
        <Typography level="body-xs" sx={{ color: grey[600] }}>
          {resolvedTarget > 0
            ? `Item Quantity: ${resolvedTarget.toLocaleString()}`
            : ""}
        </Typography>
        <Typography level="body-sm" sx={{ color: grey[700] }}>
          Current Total:{" "}
          <Box component="span" sx={{ fontWeight: 700, color: totalColor }}>
            {totalPlotted.toLocaleString()}
          </Box>
        </Typography>
      </Stack>
    </>
  );
}
