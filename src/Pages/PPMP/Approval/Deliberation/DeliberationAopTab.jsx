import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormLabel,
  IconButton,
  Input,
  Modal,
  ModalClose,
  ModalDialog,
  Option,
  Select,
  Sheet,
  Stack,
  Switch,
  Table,
  Textarea,
  Tooltip,
  Typography,
} from "@mui/joy";
import {
  Add as AddIcon,
  DeleteOutline as DeleteIcon,
  Edit as EditIcon,
  Search as SearchIcon,
  Sync as SyncIcon,
} from "@mui/icons-material";
import moment from "moment";
import { read } from "../../../../Services/RequestMethods";
import useSnackbarHook from "../../../../Hooks/SnackbarHook";
import useModalHook from "../../../../Hooks/ModalHook";

const formatCurrency = (val) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(val || 0));

function DeliberationAopTab({
  areaAop = null,
  isLoadingAreaAop = false,
  isSubmitting = false,
  canEdit = true,
  onUpdateObjective,
  onUpdateActivity,
  onStoreResource,
  onUpdateResource,
  onDestroyResource,
  onAfterSyncToPpmp,
}) {
  const { showSnack } = useSnackbarHook();
  const { setAlertDialog } = useModalHook();

  const [searchText, setSearchText] = useState("");
  const [procurableFilter, setProcurableFilter] = useState("all"); // 'all' | 'procurable' | 'non_procurable'

  // Edit Objective Modal
  const [objModal, setObjModal] = useState(null);
  const [objDescInput, setObjDescInput] = useState("");
  const [siDescInput, setSiDescInput] = useState("");

  // Edit Activity Modal
  const [actModal, setActModal] = useState(null);
  const [actForm, setActForm] = useState({
    name: "",
    activity_code: "",
    start_month: "",
    end_month: "",
    is_gad_related: false,
    first_quarter: "",
    second_quarter: "",
    third_quarter: "",
    fourth_quarter: "",
  });

  // Add Resource Modal (per activity)
  const [addResActivity, setAddResActivity] = useState(null);
  const [itemQuery, setItemQuery] = useState("");
  const [itemResults, setItemResults] = useState([]);
  const [isSearchingItems, setIsSearchingItems] = useState(false);
  const [selectedNewItem, setSelectedNewItem] = useState(null);
  const [newResForm, setNewResForm] = useState({
    purchase_type_id: 1,
    quantity: 1,
    item_cost: 0,
    expense_class: "MOOE",
    remarks: "",
  });

  // Edit Resource Modal
  const [editResModal, setEditResModal] = useState(null);
  const [editResForm, setEditResForm] = useState({
    purchase_type_id: 1,
    quantity: 1,
    item_cost: 0,
    expense_class: "MOOE",
    remarks: "",
  });

  // Live Item Search (debounced) inside Add Resource modal
  useEffect(() => {
    if (!addResActivity) return undefined;
    const trimmed = itemQuery.trim();
    if (trimmed.length < 2) {
      setItemResults([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      setIsSearchingItems(true);
      read({
        url: "search/items",
        params: { query: trimmed, per_page: 15 },
        success: (res) => {
          setItemResults(res?.data?.data ?? []);
          setIsSearchingItems(false);
        },
        failed: () => {
          setIsSearchingItems(false);
        },
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [itemQuery, addResActivity]);

  const purchaseTypes = useMemo(() => {
    if (Array.isArray(areaAop?.purchase_types) && areaAop.purchase_types.length > 0) {
      return areaAop.purchase_types;
    }
    return [
      { id: 1, code: "PROC", description: "Procurable" },
      { id: 2, code: "NONPROC", description: "Not for Procurement" },
      {
        id: 3,
        code: "NONPROC-WITH-BUDGET",
        description: "Not for Procurement but needs budget",
      },
    ];
  }, [areaAop]);

  const filteredObjectives = useMemo(() => {
    const objs = areaAop?.objectives ?? [];
    const q = searchText.trim().toLowerCase();

    return objs
      .map((obj) => {
        const objMatches =
          !q ||
          String(obj.objective_description || "").toLowerCase().includes(q) ||
          String(obj.success_indicator_description || "").toLowerCase().includes(q);

        const nextActivities = (obj.activities ?? [])
          .map((act) => {
            const actMatches =
              objMatches ||
              String(act.name || "").toLowerCase().includes(q) ||
              String(act.activity_code || "").toLowerCase().includes(q);

            const nextResources = (act.resources ?? []).filter((res) => {
              const resTypeId = Number(res.purchase_type_id);
              if (procurableFilter === "non_procurable") {
                if (res.is_procurable) return false;
              } else if (procurableFilter !== "all") {
                if (resTypeId !== Number(procurableFilter)) return false;
              }
              if (!q || actMatches) return true;
              return (
                String(res.item_name || "").toLowerCase().includes(q) ||
                String(res.item_code || "").toLowerCase().includes(q)
              );
            });

            if (q && !actMatches && nextResources.length === 0) {
              return null;
            }

            if (procurableFilter !== "all" && nextResources.length === 0) {
              return null;
            }

            return { ...act, resources: nextResources };
          })
          .filter(Boolean);

        if (nextActivities.length === 0 && (q || procurableFilter !== "all")) {
          return null;
        }
        return { ...obj, activities: nextActivities };
      })
      .filter(Boolean);
  }, [areaAop, searchText, procurableFilter]);

  const handleOpenObjModal = (obj) => {
    setObjModal(obj);
    setObjDescInput(obj.objective_description || "");
    setSiDescInput(obj.success_indicator_description || "");
  };

  const handleSaveObjective = () => {
    if (!objModal || !onUpdateObjective) return;
    onUpdateObjective(
      objModal.id,
      {
        objective_description: objDescInput,
        success_indicator_description: siDescInput,
      },
      (status, message) => {
        if (status === 200) {
          showSnack(200, "AOP objective updated.");
          setObjModal(null);
        } else {
          setAlertDialog({
            status: "error",
            title: "Update Objective Failed",
            description: message,
          });
        }
      },
    );
  };

  const handleOpenActModal = (act) => {
    setActModal(act);
    setActForm({
      name: act.name || "",
      activity_code: act.activity_code || "",
      start_month: act.start_month || "",
      end_month: act.end_month || "",
      is_gad_related: Boolean(act.is_gad_related),
      first_quarter: act.target?.first_quarter || "",
      second_quarter: act.target?.second_quarter || "",
      third_quarter: act.target?.third_quarter || "",
      fourth_quarter: act.target?.fourth_quarter || "",
    });
  };

  const handleSaveActivity = () => {
    if (!actModal || !onUpdateActivity) return;
    onUpdateActivity(
      actModal.id,
      {
        name: actForm.name,
        activity_code: actForm.activity_code,
        start_month: actForm.start_month || null,
        end_month: actForm.end_month || null,
        is_gad_related: Boolean(actForm.is_gad_related),
        target: {
          first_quarter: actForm.first_quarter,
          second_quarter: actForm.second_quarter,
          third_quarter: actForm.third_quarter,
          fourth_quarter: actForm.fourth_quarter,
        },
      },
      (status, message) => {
        if (status === 200) {
          showSnack(200, "AOP activity & targets updated.");
          setActModal(null);
        } else {
          setAlertDialog({
            status: "error",
            title: "Update Activity Failed",
            description: message,
          });
        }
      },
    );
  };

  const handleOpenAddResource = (act) => {
    setAddResActivity(act);
    setItemQuery("");
    setItemResults([]);
    setSelectedNewItem(null);
    setNewResForm({
      purchase_type_id: 1,
      quantity: 1,
      item_cost: 0,
      expense_class: "MOOE",
      remarks: "",
    });
  };

  const handleSaveNewResource = () => {
    if (!addResActivity || !selectedNewItem || !onStoreResource) return;
    onStoreResource(
      addResActivity.id,
      {
        item_id: selectedNewItem.id,
        purchase_type_id: Number(newResForm.purchase_type_id),
        quantity: Math.max(1, Number(newResForm.quantity || 1)),
        item_cost: Number(newResForm.item_cost || 0),
        expense_class: newResForm.expense_class || null,
        remarks: newResForm.remarks || undefined,
      },
      (status, message) => {
        if (status === 200) {
          showSnack(200, message);
          setAddResActivity(null);
          onAfterSyncToPpmp && onAfterSyncToPpmp();
        } else {
          setAlertDialog({
            status: "error",
            title: "Add Resource Failed",
            description: message,
          });
        }
      },
    );
  };

  const handleQuickTogglePurchaseType = (res, nextPurchaseTypeId) => {
    if (!onUpdateResource || !canEdit || isSubmitting) return;
    if (Number(res.purchase_type_id) === Number(nextPurchaseTypeId)) return;
    onUpdateResource(
      res.id,
      {
        purchase_type_id: Number(nextPurchaseTypeId),
        remarks: `Changed procurable status from AOP Deliberation tab`,
      },
      (status, message) => {
        if (status === 200) {
          showSnack(200, message);
          onAfterSyncToPpmp && onAfterSyncToPpmp();
        } else {
          setAlertDialog({
            status: "error",
            title: "Status Update Failed",
            description: message,
          });
        }
      },
    );
  };

  const handleOpenEditResource = (res) => {
    setEditResModal(res);
    setEditResForm({
      purchase_type_id: Number(res.purchase_type_id || 1),
      quantity: Number(res.quantity || 1),
      item_cost: Number(res.unit_cost || 0),
      expense_class: res.expense_class || "MOOE",
      remarks: "",
    });
  };

  const handleSaveEditResource = () => {
    if (!editResModal || !onUpdateResource) return;
    onUpdateResource(
      editResModal.id,
      {
        purchase_type_id: Number(editResForm.purchase_type_id),
        quantity: Math.max(1, Number(editResForm.quantity || 1)),
        item_cost: Number(editResForm.item_cost || 0),
        expense_class: editResForm.expense_class || null,
        remarks: editResForm.remarks || undefined,
      },
      (status, message) => {
        if (status === 200) {
          showSnack(200, message);
          setEditResModal(null);
          onAfterSyncToPpmp && onAfterSyncToPpmp();
        } else {
          setAlertDialog({
            status: "error",
            title: "Update Resource Failed",
            description: message,
          });
        }
      },
    );
  };

  const handleDeleteResource = (res) => {
    if (!onDestroyResource || !canEdit) return;
    onDestroyResource(
      res.id,
      { remarks: `Deleted resource '${res.item_name}' during AOP deliberation` },
      (status, message) => {
        if (status === 200) {
          showSnack(200, message);
          onAfterSyncToPpmp && onAfterSyncToPpmp();
        } else {
          setAlertDialog({
            status: "error",
            title: "Delete Resource Failed",
            description: message,
          });
        }
      },
    );
  };

  if (isLoadingAreaAop && !areaAop) {
    return (
      <Stack alignItems="center" justifyContent="center" py={8} flex={1}>
        <CircularProgress size="md" />
        <Typography level="body-sm" mt={1.5} textColor="neutral.500">
          Loading office AOP objectives, activities, and resources...
        </Typography>
      </Stack>
    );
  }

  if (!areaAop) {
    return (
      <Stack alignItems="center" justifyContent="center" py={8} flex={1}>
        <Typography level="body-sm" textColor="neutral.500">
          No AOP application found for this office.
        </Typography>
      </Stack>
    );
  }

  const summary = areaAop.summary || {};

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
        overflow: "hidden",
      }}
    >
      {/* AOP Summary Metrics Strip */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, minmax(0, 1fr))" },
          borderRadius: "8px",
          border: "1px solid #d9e2ec",
          backgroundColor: "white",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <Box sx={{ p: 1.5, borderRight: "1px solid #e6edf3" }}>
          <Typography level="body-xs" textColor="neutral.600">
            Total AOP Cost ({summary.activities_count || 0} activities)
          </Typography>
          <Typography level="title-md" fontWeight={700} color="primary">
            {formatCurrency(summary.total_aop_cost)}
          </Typography>
        </Box>
        <Box sx={{ p: 1.5, borderRight: "1px solid #e6edf3" }}>
          <Typography level="body-xs" textColor="neutral.600">
            Procurable (In PPMP • {summary.procurable_count || 0} items)
          </Typography>
          <Typography level="title-md" fontWeight={700} sx={{ color: "#15803d" }}>
            {formatCurrency(summary.procurable_total)}
          </Typography>
        </Box>
        <Box sx={{ p: 1.5, borderRight: "1px solid #e6edf3" }}>
          <Typography level="body-xs" textColor="neutral.600">
            Non-Procurable ({summary.non_procurable_count || 0} items)
          </Typography>
          <Typography level="title-md" fontWeight={700} textColor="neutral.700">
            {formatCurrency(summary.non_procurable_total)}
          </Typography>
        </Box>
        <Box sx={{ p: 1.5, backgroundColor: "#f3faf6" }}>
          <Typography level="body-xs" sx={{ color: "#15803d" }}>
            Synced Office PPMP Total
          </Typography>
          <Typography level="title-md" fontWeight={700} sx={{ color: "#15803d" }}>
            {formatCurrency(
              Number(summary.regular_ppmp_total || 0) +
              Number(summary.dispensed_ppmp_total || 0),
            )}
          </Typography>
        </Box>
      </Box>

      {/* Filter & Search Bar */}
      <Stack
        direction="row"
        spacing={1.25}
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        flexShrink={0}
      >
        <Input
          size="sm"
          startDecorator={<SearchIcon fontSize="small" />}
          placeholder="Search objectives, activities, or resources..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          sx={{ width: { xs: "100%", sm: 320 }, backgroundColor: "white" }}
        />

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <Chip
            size="sm"
            variant="soft"
            color="primary"
            startDecorator={<SyncIcon sx={{ fontSize: 14 }} />}
          >
            Procurables sync live with PPMP & Dispensing Units
          </Chip>

          <Select
            size="sm"
            value={procurableFilter}
            onChange={(e, val) => val && setProcurableFilter(val)}
            sx={{ minWidth: 260, backgroundColor: "white" }}
          >
            <Option value="all">All Resources</Option>
            {purchaseTypes.map((pt) => (
              <Option key={pt.id} value={String(pt.id)}>
                {pt.description}
              </Option>
            ))}
            <Option value="non_procurable">All Non-Procurable</Option>
          </Select>
        </Stack>
      </Stack>

      {/* Scrollable AOP Objectives & Activities Tree */}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", pr: 0.5 }}>
        <Stack spacing={2} pb={2}>
          {filteredObjectives.length === 0 ? (
            <Sheet
              variant="outlined"
              sx={{ p: 4, borderRadius: "10px", textAlign: "center", bgcolor: "white" }}
            >
              <Typography level="body-sm" textColor="neutral.500">
                No matching objectives or resources found.
              </Typography>
            </Sheet>
          ) : (
            filteredObjectives.map((obj, idx) => (
              <Sheet
                key={obj.id}
                variant="outlined"
                sx={{
                  borderRadius: "10px",
                  borderColor: "#d9e2ec",
                  backgroundColor: "white",
                  overflow: "hidden",
                }}
              >
                {/* Objective Header */}
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  spacing={2}
                  sx={{
                    px: 2,
                    py: 1.5,
                    backgroundColor: "#f8fafc",
                    borderBottom: "1px solid #e6edf3",
                  }}
                >
                  <Box sx={{ flex: 1 }}>
                    <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                      <Chip size="sm" variant="soft" color="primary" fontWeight={600}>
                        Objective #{idx + 1} • {obj.function_type}
                      </Chip>
                      {obj.objective_code && (
                        <Typography level="body-xs" fontWeight={600} textColor="neutral.600">
                          {obj.objective_code}
                        </Typography>
                      )}
                    </Stack>
                    <Typography level="title-sm" fontWeight={600} color="neutral">
                      {obj.objective_description}
                    </Typography>
                    <Typography level="body-xs" textColor="neutral.600" mt={0.25}>
                      <strong>Success Indicator:</strong>{" "}
                      {obj.success_indicator_description || "Not specified"}
                    </Typography>
                  </Box>

                  {canEdit && (
                    <Button
                      size="sm"
                      variant="outlined"
                      color="neutral"
                      startDecorator={<EditIcon fontSize="small" />}
                      onClick={() => handleOpenObjModal(obj)}
                      sx={{ backgroundColor: "white", flexShrink: 0 }}
                    >
                      Edit Objective
                    </Button>
                  )}
                </Stack>

                {/* Activities List */}
                <Stack divider={<Divider />} spacing={0}>
                  {(obj.activities ?? []).length === 0 ? (
                    <Typography level="body-xs" textColor="neutral.500" p={2}>
                      No activities under this objective.
                    </Typography>
                  ) : (
                    obj.activities.map((act) => (
                      <Box key={act.id} sx={{ p: 2 }}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="flex-start"
                          spacing={1.5}
                          mb={1}
                        >
                          <Box sx={{ flex: 1 }}>
                            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                              {act.activity_code && (
                                <Chip size="sm" variant="outlined" color="neutral">
                                  {act.activity_code}
                                </Chip>
                              )}
                              <Typography level="title-sm" fontWeight={700}>
                                {act.name}
                              </Typography>
                              {act.is_gad_related && (
                                <Chip size="sm" variant="soft" color="success">
                                  GAD Related
                                </Chip>
                              )}
                            </Stack>
                            <Typography level="body-xs" textColor="neutral.500" mt={0.25}>
                              Duration:{" "}
                              {act.start_month
                                ? moment(act.start_month).format("MMM YYYY")
                                : "—"}
                              {" – "}
                              {act.end_month
                                ? moment(act.end_month).format("MMM YYYY")
                                : "—"}
                              {" • "}
                              <strong>Activity Cost: {formatCurrency(act.cost)}</strong>
                            </Typography>

                            {act.target && (
                              <Stack direction="row" spacing={1} flexWrap="wrap" mt={0.75}>
                                <Chip size="sm" variant="soft" color="neutral">
                                  Q1: {act.target.first_quarter || "—"}
                                </Chip>
                                <Chip size="sm" variant="soft" color="neutral">
                                  Q2: {act.target.second_quarter || "—"}
                                </Chip>
                                <Chip size="sm" variant="soft" color="neutral">
                                  Q3: {act.target.third_quarter || "—"}
                                </Chip>
                                <Chip size="sm" variant="soft" color="neutral">
                                  Q4: {act.target.fourth_quarter || "—"}
                                </Chip>
                              </Stack>
                            )}
                          </Box>

                          {canEdit && (
                            <Stack direction="row" spacing={0.75} flexShrink={0}>
                              <Button
                                size="sm"
                                variant="outlined"
                                color="neutral"
                                startDecorator={<EditIcon fontSize="small" />}
                                onClick={() => handleOpenActModal(act)}
                              >
                                Edit Activity
                              </Button>
                              <Button
                                size="sm"
                                variant="solid"
                                startDecorator={<AddIcon fontSize="small" />}
                                onClick={() => handleOpenAddResource(act)}
                                sx={{ backgroundColor: "#0b3a57" }}
                              >
                                Add Resource
                              </Button>
                            </Stack>
                          )}
                        </Stack>

                        {/* Resources Table */}
                        {(act.resources ?? []).length === 0 ? (
                          <Typography level="body-xs" textColor="neutral.500" pl={0.5}>
                            No resources listed for this activity.
                          </Typography>
                        ) : (
                          <Sheet
                            variant="outlined"
                            sx={{
                              borderRadius: "8px",
                              overflow: "hidden",
                              borderColor: "#e6edf3",
                            }}
                          >
                            <Table
                              size="sm"
                              sx={{
                                "& th": {
                                  backgroundColor: "#f8fafc",
                                  fontSize: "12px",
                                  fontWeight: 600,
                                },
                                "& td": { fontSize: "12px", py: 0.75 },
                              }}
                            >
                              <thead>
                                <tr>
                                  <th>Item / Resource</th>
                                  <th style={{ width: 70, textAlign: "right" }}>Qty</th>
                                  <th style={{ width: 110, textAlign: "right" }}>Unit Cost</th>
                                  <th style={{ width: 115, textAlign: "right" }}>Total Cost</th>
                                  <th style={{ width: 220 }}>Procurable Status</th>
                                  <th style={{ width: 170 }}>PPMP Sync</th>
                                  {canEdit && <th style={{ width: 82, textAlign: "right" }}>Actions</th>}
                                </tr>
                              </thead>
                              <tbody>
                                {act.resources.map((res) => (
                                  <tr key={res.id}>
                                    <td>
                                      <Typography level="body-xs" fontWeight={600} color="neutral">
                                        {res.item_name}
                                      </Typography>
                                      <Typography level="body-xs" textColor="neutral.500">
                                        {res.item_code || "No code"} • {res.unit}
                                        {res.expense_class ? ` • ${res.expense_class}` : ""}
                                      </Typography>
                                    </td>
                                    <td style={{ textAlign: "right", fontWeight: 600 }}>
                                      {res.quantity}
                                    </td>
                                    <td style={{ textAlign: "right" }}>
                                      {formatCurrency(res.unit_cost)}
                                    </td>
                                    <td style={{ textAlign: "right", fontWeight: 600 }}>
                                      {formatCurrency(res.total_cost)}
                                    </td>
                                    <td>
                                      {canEdit ? (
                                        <Select
                                          size="sm"
                                          disabled={isSubmitting}
                                          value={Number(res.purchase_type_id)}
                                          color={res.is_procurable ? "success" : "warning"}
                                          variant="soft"
                                          onChange={(e, val) =>
                                            val && handleQuickTogglePurchaseType(res, val)
                                          }
                                        >
                                          {purchaseTypes.map((pt) => (
                                            <Option key={pt.id} value={Number(pt.id)}>
                                              {pt.description}
                                            </Option>
                                          ))}
                                        </Select>
                                      ) : (
                                        <Chip
                                          size="sm"
                                          variant="soft"
                                          color={res.is_procurable ? "success" : "warning"}
                                        >
                                          {res.purchase_type_label}
                                        </Chip>
                                      )}
                                    </td>
                                    <td>
                                      {res.is_procurable ? (
                                        res.ppmp_sync?.is_dispensed ? (
                                          <Chip size="sm" variant="soft" color="primary">
                                            Dispensed ({res.ppmp_sync.dispensing_area_code})
                                          </Chip>
                                        ) : res.ppmp_sync?.in_ppmp ? (
                                          <Chip size="sm" variant="soft" color="success">
                                            In Regular PPMP
                                          </Chip>
                                        ) : (
                                          <Chip size="sm" variant="soft" color="neutral">
                                            Procurable (Pending)
                                          </Chip>
                                        )
                                      ) : Number(res.purchase_type_id) === 3 ? (
                                        <Chip size="sm" variant="soft" color="warning">
                                          Needs Budget (Not in PPMP)
                                        </Chip>
                                      ) : (
                                        <Chip size="sm" variant="soft" color="neutral">
                                          Excluded from PPMP
                                        </Chip>
                                      )}
                                    </td>
                                    {canEdit && (
                                      <td style={{ textAlign: "right" }}>
                                        <Stack direction="row" spacing={0.25} justifyContent="flex-end">
                                          <Tooltip title="Edit quantity, cost, or category">
                                            <IconButton
                                              size="sm"
                                              variant="plain"
                                              onClick={() => handleOpenEditResource(res)}
                                            >
                                              <EditIcon fontSize="small" />
                                            </IconButton>
                                          </Tooltip>
                                          <Tooltip title="Delete resource from AOP">
                                            <IconButton
                                              size="sm"
                                              variant="plain"
                                              color="danger"
                                              disabled={isSubmitting}
                                              onClick={() => handleDeleteResource(res)}
                                            >
                                              <DeleteIcon fontSize="small" />
                                            </IconButton>
                                          </Tooltip>
                                        </Stack>
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </Table>
                          </Sheet>
                        )}
                      </Box>
                    ))
                  )}
                </Stack>
              </Sheet>
            ))
          )}
        </Stack>
      </Box>

      {/* EDIT OBJECTIVE MODAL */}
      <Modal open={Boolean(objModal)} onClose={() => setObjModal(null)}>
        <ModalDialog sx={{ maxWidth: 520, width: "95vw", borderRadius: "12px" }}>
          <ModalClose />
          <Typography level="title-lg" fontWeight={700}>
            Edit AOP Objective & Success Indicator
          </Typography>
          <Divider sx={{ my: 1 }} />
          <Stack spacing={1.5}>
            <FormControl>
              <FormLabel>Objective Description</FormLabel>
              <Textarea
                minRows={3}
                value={objDescInput}
                onChange={(e) => setObjDescInput(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel>Success Indicator</FormLabel>
              <Textarea
                minRows={2}
                value={siDescInput}
                onChange={(e) => setSiDescInput(e.target.value)}
              />
            </FormControl>
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button variant="outlined" color="neutral" onClick={() => setObjModal(null)}>
                Cancel
              </Button>
              <Button
                variant="solid"
                loading={isSubmitting}
                onClick={handleSaveObjective}
                sx={{ backgroundColor: "#0b3a57" }}
              >
                Save Changes
              </Button>
            </Stack>
          </Stack>
        </ModalDialog>
      </Modal>

      {/* EDIT ACTIVITY MODAL */}
      <Modal open={Boolean(actModal)} onClose={() => setActModal(null)}>
        <ModalDialog sx={{ maxWidth: 560, width: "95vw", borderRadius: "12px" }}>
          <ModalClose />
          <Typography level="title-lg" fontWeight={700}>
            Edit Activity & Quarterly Targets
          </Typography>
          <Divider sx={{ my: 1 }} />
          <Stack spacing={1.25}>
            <FormControl>
              <FormLabel>Activity Name</FormLabel>
              <Textarea
                minRows={2}
                value={actForm.name}
                onChange={(e) => setActForm((p) => ({ ...p, name: e.target.value }))}
              />
            </FormControl>
            <Stack direction="row" spacing={1.25}>
              <FormControl sx={{ flex: 1 }}>
                <FormLabel>Activity Code</FormLabel>
                <Input
                  value={actForm.activity_code}
                  onChange={(e) =>
                    setActForm((p) => ({ ...p, activity_code: e.target.value }))
                  }
                />
              </FormControl>
              <FormControl sx={{ justifyContent: "flex-end" }}>
                <Stack direction="row" spacing={1} alignItems="center" pb={0.75}>
                  <Switch
                    checked={actForm.is_gad_related}
                    onChange={(e) =>
                      setActForm((p) => ({ ...p, is_gad_related: e.target.checked }))
                    }
                  />
                  <Typography level="body-sm">GAD Related</Typography>
                </Stack>
              </FormControl>
            </Stack>
            <Stack direction="row" spacing={1.25}>
              <FormControl sx={{ flex: 1 }}>
                <FormLabel>Start Date</FormLabel>
                <Input
                  type="date"
                  value={actForm.start_month}
                  onChange={(e) =>
                    setActForm((p) => ({ ...p, start_month: e.target.value }))
                  }
                />
              </FormControl>
              <FormControl sx={{ flex: 1 }}>
                <FormLabel>End Date</FormLabel>
                <Input
                  type="date"
                  value={actForm.end_month}
                  onChange={(e) =>
                    setActForm((p) => ({ ...p, end_month: e.target.value }))
                  }
                />
              </FormControl>
            </Stack>
            <Divider />
            <Typography level="title-sm" fontWeight={600}>
              Quarterly Targets
            </Typography>
            <Stack direction="row" spacing={1.25}>
              <FormControl sx={{ flex: 1 }}>
                <FormLabel>Q1</FormLabel>
                <Input
                  value={actForm.first_quarter}
                  onChange={(e) =>
                    setActForm((p) => ({ ...p, first_quarter: e.target.value }))
                  }
                />
              </FormControl>
              <FormControl sx={{ flex: 1 }}>
                <FormLabel>Q2</FormLabel>
                <Input
                  value={actForm.second_quarter}
                  onChange={(e) =>
                    setActForm((p) => ({ ...p, second_quarter: e.target.value }))
                  }
                />
              </FormControl>
            </Stack>
            <Stack direction="row" spacing={1.25}>
              <FormControl sx={{ flex: 1 }}>
                <FormLabel>Q3</FormLabel>
                <Input
                  value={actForm.third_quarter}
                  onChange={(e) =>
                    setActForm((p) => ({ ...p, third_quarter: e.target.value }))
                  }
                />
              </FormControl>
              <FormControl sx={{ flex: 1 }}>
                <FormLabel>Q4</FormLabel>
                <Input
                  value={actForm.fourth_quarter}
                  onChange={(e) =>
                    setActForm((p) => ({ ...p, fourth_quarter: e.target.value }))
                  }
                />
              </FormControl>
            </Stack>
            <Stack direction="row" spacing={1} justifyContent="flex-end" mt={1}>
              <Button variant="outlined" color="neutral" onClick={() => setActModal(null)}>
                Cancel
              </Button>
              <Button
                variant="solid"
                loading={isSubmitting}
                onClick={handleSaveActivity}
                sx={{ backgroundColor: "#0b3a57" }}
              >
                Save Activity
              </Button>
            </Stack>
          </Stack>
        </ModalDialog>
      </Modal>

      {/* ADD RESOURCE MODAL */}
      <Modal open={Boolean(addResActivity)} onClose={() => setAddResActivity(null)}>
        <ModalDialog sx={{ maxWidth: 560, width: "95vw", borderRadius: "12px" }}>
          <ModalClose />
          <Typography level="title-lg" fontWeight={700}>
            Add Resource to Activity
          </Typography>
          <Typography level="body-xs" textColor="neutral.500">
            {addResActivity?.name}
          </Typography>
          <Divider sx={{ my: 1 }} />

          <Stack spacing={1.25}>
            <FormControl required>
              <FormLabel>Search Catalog Item</FormLabel>
              <Input
                startDecorator={<SearchIcon fontSize="small" />}
                endDecorator={isSearchingItems ? <CircularProgress size="sm" /> : null}
                placeholder="Type at least 2 characters (e.g. Bond Paper, Alcohol)..."
                value={itemQuery}
                onChange={(e) => setItemQuery(e.target.value)}
              />
            </FormControl>

            {itemResults.length > 0 && (
              <Sheet
                variant="outlined"
                sx={{ maxHeight: 160, overflowY: "auto", borderRadius: "8px" }}
              >
                {itemResults.map((it) => {
                  const isSelected = selectedNewItem?.id === it.id;
                  return (
                    <Box
                      key={it.id}
                      onClick={() => {
                        setSelectedNewItem(it);
                        setNewResForm((p) => ({
                          ...p,
                          item_cost: Number(it.estimated_budget || 0),
                        }));
                      }}
                      sx={{
                        px: 1.5,
                        py: 0.75,
                        cursor: "pointer",
                        backgroundColor: isSelected ? "#eef6fb" : "white",
                        borderBottom: "1px solid #f1f5f9",
                        "&:hover": { backgroundColor: "#f8fafc" },
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography level="body-xs" fontWeight={600}>
                          {it.name}
                        </Typography>
                        <Typography level="body-xs" fontWeight={600} color="primary">
                          {formatCurrency(it.estimated_budget)} / {it.item_unit?.name || "unit"}
                        </Typography>
                      </Stack>
                    </Box>
                  );
                })}
              </Sheet>
            )}

            {selectedNewItem && (
              <Chip color="primary" variant="soft">
                Selected: {selectedNewItem.name}
              </Chip>
            )}

            <FormControl required>
              <FormLabel>Procurable Classification</FormLabel>
              <Select
                value={Number(newResForm.purchase_type_id)}
                onChange={(e, val) =>
                  val && setNewResForm((p) => ({ ...p, purchase_type_id: val }))
                }
              >
                {purchaseTypes.map((pt) => (
                  <Option key={pt.id} value={Number(pt.id)}>
                    {pt.description}
                  </Option>
                ))}
              </Select>
            </FormControl>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr 1fr" },
                gap: 1.25,
                width: "100%",
              }}
            >
              <FormControl required sx={{ minWidth: 0 }}>
                <FormLabel>Quantity</FormLabel>
                <Input
                  type="number"
                  value={newResForm.quantity}
                  onChange={(e) =>
                    setNewResForm((p) => ({ ...p, quantity: e.target.value }))
                  }
                  slotProps={{ input: { min: 1 } }}
                  sx={{ width: "100%", minWidth: 0 }}
                />
              </FormControl>
              <FormControl required sx={{ minWidth: 0 }}>
                <FormLabel>Unit Cost (PHP)</FormLabel>
                <Input
                  type="number"
                  value={newResForm.item_cost}
                  onChange={(e) =>
                    setNewResForm((p) => ({ ...p, item_cost: e.target.value }))
                  }
                  slotProps={{ input: { min: 0, step: "0.01" } }}
                  sx={{ width: "100%", minWidth: 0 }}
                />
              </FormControl>
              <FormControl sx={{ minWidth: 0 }}>
                <FormLabel>Expense Class</FormLabel>
                <Select
                  value={newResForm.expense_class}
                  onChange={(e, val) =>
                    setNewResForm((p) => ({ ...p, expense_class: val || "MOOE" }))
                  }
                  sx={{ width: "100%", minWidth: 0 }}
                >
                  <Option value="MOOE">MOOE</Option>
                  <Option value="CO">CO</Option>
                </Select>
              </FormControl>
            </Box>

            <FormControl>
              <FormLabel>Remarks (optional)</FormLabel>
              <Input
                value={newResForm.remarks}
                onChange={(e) =>
                  setNewResForm((p) => ({ ...p, remarks: e.target.value }))
                }
                placeholder="Reason for adding this resource..."
              />
            </FormControl>

            <Stack direction="row" spacing={1} justifyContent="flex-end" mt={1}>
              <Button
                variant="outlined"
                color="neutral"
                onClick={() => setAddResActivity(null)}
              >
                Cancel
              </Button>
              <Button
                variant="solid"
                loading={isSubmitting}
                disabled={!selectedNewItem}
                onClick={handleSaveNewResource}
                sx={{ backgroundColor: "#0b3a57" }}
              >
                Add & Sync
              </Button>
            </Stack>
          </Stack>
        </ModalDialog>
      </Modal>

      {/* EDIT RESOURCE MODAL */}
      <Modal open={Boolean(editResModal)} onClose={() => setEditResModal(null)}>
        <ModalDialog sx={{ maxWidth: 480, width: "95vw", borderRadius: "12px" }}>
          <ModalClose />
          <Typography level="title-lg" fontWeight={700}>
            Edit Resource
          </Typography>
          <Typography level="body-xs" textColor="neutral.600">
            {editResModal?.item_name}
          </Typography>
          <Divider sx={{ my: 1 }} />
          <Stack spacing={1.25}>
            <FormControl required>
              <FormLabel>Procurable Classification</FormLabel>
              <Select
                value={Number(editResForm.purchase_type_id)}
                onChange={(e, val) =>
                  val && setEditResForm((p) => ({ ...p, purchase_type_id: val }))
                }
              >
                {purchaseTypes.map((pt) => (
                  <Option key={pt.id} value={Number(pt.id)}>
                    {pt.description}
                  </Option>
                ))}
              </Select>
            </FormControl>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 1.25,
                width: "100%",
              }}
            >
              <FormControl required sx={{ minWidth: 0 }}>
                <FormLabel>Quantity</FormLabel>
                <Input
                  type="number"
                  value={editResForm.quantity}
                  onChange={(e) =>
                    setEditResForm((p) => ({ ...p, quantity: e.target.value }))
                  }
                  slotProps={{ input: { min: 1 } }}
                  sx={{ width: "100%", minWidth: 0 }}
                />
              </FormControl>
              <FormControl required sx={{ minWidth: 0 }}>
                <FormLabel>Unit Cost</FormLabel>
                <Input
                  type="number"
                  value={editResForm.item_cost}
                  onChange={(e) =>
                    setEditResForm((p) => ({ ...p, item_cost: e.target.value }))
                  }
                  slotProps={{ input: { min: 0, step: "0.01" } }}
                  sx={{ width: "100%", minWidth: 0 }}
                />
              </FormControl>
            </Box>
            <FormControl>
              <FormLabel>Expense Class</FormLabel>
              <Select
                value={editResForm.expense_class}
                onChange={(e, val) =>
                  setEditResForm((p) => ({ ...p, expense_class: val || "MOOE" }))
                }
              >
                <Option value="MOOE">MOOE</Option>
                <Option value="CO">CO</Option>
              </Select>
            </FormControl>
            <FormControl>
              <FormLabel>Remarks (optional)</FormLabel>
              <Input
                value={editResForm.remarks}
                onChange={(e) =>
                  setEditResForm((p) => ({ ...p, remarks: e.target.value }))
                }
                placeholder="Reason for adjustment..."
              />
            </FormControl>
            <Stack direction="row" spacing={1} justifyContent="flex-end" mt={1}>
              <Button variant="outlined" color="neutral" onClick={() => setEditResModal(null)}>
                Cancel
              </Button>
              <Button
                variant="solid"
                loading={isSubmitting}
                onClick={handleSaveEditResource}
                sx={{ backgroundColor: "#0b3a57" }}
              >
                Save & Sync
              </Button>
            </Stack>
          </Stack>
        </ModalDialog>
      </Modal>
    </Box>
  );
}

export default DeliberationAopTab;
