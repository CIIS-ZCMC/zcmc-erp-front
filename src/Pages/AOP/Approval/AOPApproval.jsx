import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import PageTitle from "../../../Components/Common/PageTitle";
import { AOP_CONSTANTS, API } from "../../../Data/constants";
import ContainerComponent from "../../../Components/Common/ContainerComponent";
import { Box, Grid, Link, Stack } from "@mui/joy";
import InputComponent from "../../../Components/Form/InputComponent";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  useAOPApplications,
  useAOPApplicationsActions,
} from "../../../Hooks/AOP/AOPApplicationsHook";
import AOPCardComponent from "../../../Components/Common/Card/AOPCardComponent";
import { localStorageSetter } from "../../../Utils/LocalStorage";
import DrawerComponent from "../../../Components/Common/DrawerComponent";
import StepperComponent from "../../../Components/Stepper/StepperComponent";
import TabComponent from "../../../Components/Common/TabComponent";
import { approvalPageTabs } from "../../../Data/Options";
import YearSelectorComponent from "../../../Components/Form/YearSelectorComponent";
import NoResultComponent from "../../../Components/Common/Table/NoResultComponent";
import {
  useApprovalActions,
  useApprovalLoading,
  useApprovalTimeline,
} from "../../../Hooks/AOP/AOPApprovalHook";
import useTimelineHook from "../../../Hooks/AOP/TimelineHook";
import useTimelinesStore from "../../../Store/TimelinesStore";
import { ThreeDotsLoader } from "../../../Components/Common/Loading/ThreeDotsLoader";
import PageLoader from "../../../Components/Loading/PageLoader";
import { ThreeDots } from "react-loader-spinner";
import debounce from "lodash.debounce";
import useAOPStore, { useAOPActions } from "../../../Store/AOPStore";
import useAOPHook from "../../../Hooks/AOP/AOPHook";
import { nextYear } from "../../../Utils/Functions";
import { CalendarToday, FileDownload } from "@mui/icons-material";
import ButtonComponent from "@Components/Common/ButtonComponent";
import useSnackbarHook from "../../../Hooks/SnackbarHook";
import { useUserTypes } from "../../../Store/AuthStore";
import { useActivityActions } from "../../../Hooks/AOP/ActivityHook";

const AOPApproval = () => {
  const navigate = useNavigate();

  // HOOKS
  const { getAOPApplications, getAOPApplicationById } =
    useAOPApplicationsActions();
  const AOPApplications = useAOPApplications();
  const { getAOPApprovalTimeline, generateWFP } = useApprovalActions();
  const { clearActivityStore } = useActivityActions();
  const approvalTimeline = useApprovalTimeline();
  const isLoading = useApprovalLoading();
  const { isPlanning } = useUserTypes();

  //ADDED HOOKS
  const { getAopYearList, exportAOP } = useAOPHook();
  const { showSnack } = useSnackbarHook();
  const { timelines, approverTimelines } = useTimelinesStore();
  const { yearDetails } = useAOPStore();
  const { setFiscalYear } = useAOPActions();
  const { timelines: applicationTimelines, filters } = timelines;
  const { status_id, year: currentFiscalYear } = filters || {};
  const { next_year_included, years } = yearDetails || {};

  // STATES
  const [openTimelineModal, setOpenTimelineModal] = useState(false);
  const [timelineLoadingId, setTimelineLoadingId] = useState(null);
  const [index, setIndex] = useState(8);
  const [year, setYear] = useState(nextYear);
  const [search, setSearch] = useState("");
  const [pageLoading, setPageLoading] = useState("");
  const [isFetchLoading, setIsFetchLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // FUNCTIONS
  const handleClickCard = (id, area_code) => {
    clearActivityStore();
    localStorageSetter("aop_application_id", id);
    localStorageSetter("aop_application_area_code", area_code);

    navigate(`/approval/objectives/${id}`);
  };

  const handleExportAOP = (item) => {
    const aopId = item?.aop_application_id || item?.id;
    const preparedByCode =
      item?.current_timeline?.actor?.area || item?.area_code || "AOP";
    const aopYear = item?.fiscal_year || year;

    if (!aopId) {
      showSnack(400, "No AOP Application found to export.");
      return;
    }

    const aopData = {
      id: aopId,
      prepared_by_code: preparedByCode,
      year: aopYear,
    };

    exportAOP((status, message) => {
      showSnack(status, message);
    }, aopData);
  };

  const handleGenerate = () => {
    setDownloading(true);

    generateWFP(
      { year }, // params
      (status, msg) => {
        if (status === 200) {
          showSnack(status, msg);
          setDownloading(false);
        } else {
          showSnack(error, msg);
        }
      },
    );
  };

  const handleViewTimeline = (id) => {
    setOpenTimelineModal(true);
    setTimelineLoadingId(id);
    getAOPApprovalTimeline(id, () => {
      setTimelineLoadingId(null);
    });
  };

  const onLeftClick = useCallback(
    (id, area) => () => handleClickCard(id, area),
    [],
  );

  useEffect(() => {
    getAopYearList((status, message) => {
      if (!(status >= 200 && status < 300)) {
        // if status not success
        return; //Toast error
      }
    });
  }, []);

  const debouncedFetch = useMemo(
    () =>
      debounce((params) => {
        setIsFetchLoading(true);
        getAOPApplications(params, () => {
          setIsFetchLoading(false);
        });
      }, 300),
    [getAOPApplications],
  );

  useEffect(() => {
    if (year) {
      setFiscalYear(year);
    }

    debouncedFetch({
      search,
      year,
      status_id: index,
    });

    return () => {
      debouncedFetch.cancel();
    };
  }, [search, year, index, debouncedFetch, setFiscalYear]);

  return (
    <Fragment>
      <Stack gap={3}>
        <PageTitle
          title={AOP_CONSTANTS?.APPLICATION_TITLE + " " + year}
          description={AOP_CONSTANTS?.AOP_REQUEST_SUBHEADING}
        />

        <ContainerComponent
          title={"List of AOP with PPMP requests"}
          description={
            "Each area can have only one request per year. Open a request to begin processing."
          }
          actions={
            <ButtonComponent
              label={"Generate WFP"}
              width={downloading ? "250px" : "200px"}
              onClick={() => handleGenerate()}
              isLoading={downloading}
              loadingLabel={"Generating WFP..."}
              startDecorator={<FileDownload />}
              disabled={!isPlanning}
            />
          }
        >
          <Stack gap={3} mt={3}>
            {/* check this  */}
            <TabComponent
              tabs={approvalPageTabs}
              index={index}
              setIndex={setIndex}
            />

            <Stack
              direction={"row"}
              justifyContent={"space-between"}
              alignItems={"center"}
            >
              <InputComponent
                label={"Search"}
                placeholder="Find records by document number, year, items, etc."
                width={400}
                color="primary"
                startDecorator={<Search size={14} />}
                setValue={setSearch}
                value={search}
              />
              <Stack direction={"row"} gap={2} alignItems={"center"}>
                {years?.length > 0 && (
                  <YearSelectorComponent
                    width="150px"
                    label={"Select year"}
                    setValue={setYear}
                    options={years}
                    value={{ year }}
                    startDecorator={<CalendarToday sx={{ fontSize: 15 }} />}
                  />
                )}
                {(search || year) && (
                  <Link
                    component="button"
                    onClick={() => {
                      setSearch("");
                      setYear(nextYear);
                    }}
                    sx={{
                      fontSize: 13,
                      color: "primary.600",
                      fontWeight: 500,
                      textDecoration: "none",
                      "&:hover": { textDecoration: "underline" },
                    }}
                  >
                    Clear filters
                  </Link>
                )}
              </Stack>
            </Stack>
            {/* LIST */}
            <Box
              sx={{
                flexGrow: 1,
                minHeight: "40vh",
                maxHeight: "60vh",
                overflowY: "auto",
                overflowX: "hidden",
                width: "100%",
                boxSizing: "border-box",
              }}
            >
              {isFetchLoading ? (
                <Box
                  display="flex"
                  alignItems={"center"}
                  justifyContent={"center"}
                  width="100%"
                  minHeight="40vh"
                >
                  <ThreeDots
                    visible={true}
                    width="80"
                    color="#003049"
                    radius="9"
                    ariaLabel="three-dots-loading"
                    wrapperStyle={{}}
                    wrapperClass=""
                  />
                </Box>
              ) : AOPApplications?.length === 0 ? (
                <Box
                  display="flex"
                  alignItems={"center"}
                  justifyContent={"center"}
                  width="100%"
                  height="55vh"
                >
                  <NoResultComponent />
                </Box>
              ) : (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      md: "repeat(2, minmax(0, 1fr))",
                      xl: "repeat(3, minmax(0, 1fr))",
                    },
                    gap: 2.2,
                    width: "100%",
                    boxSizing: "border-box",
                    alignItems: "stretch",
                  }}
                >
                  {AOPApplications?.map(
                    ({
                      id,
                      current_timeline,
                      fiscal_year,
                      area_code,
                      ppmp_application,
                      aop_application_id,
                      ppmp_total,
                    }) => {
                      const {
                        date_approved,
                        date_returned,
                        date_created,
                        status_name,
                        status_id,
                        actor,
                      } = current_timeline;

                      return (
                        <Box key={id} sx={{ minWidth: 0, boxSizing: "border-box" }}>
                          <AOPCardComponent
                            year={fiscal_year}
                            date_approved={date_approved}
                            date_requested={date_created}
                            date_returned={date_returned}
                            area_code={actor?.area}
                            statusLabel={status_name}
                            status={status_id}
                            total_cost={ppmp_total}
                            handlePrint={() =>
                              handleExportAOP({
                                id,
                                current_timeline,
                                fiscal_year,
                                area_code,
                                aop_application_id,
                                ppmp_application,
                              })
                            }
                            leftClick={onLeftClick(
                              aop_application_id,
                              area_code,
                            )}
                            rightClick={() =>
                              handleViewTimeline(aop_application_id)
                            }
                            isTimelineLoading={
                              timelineLoadingId === aop_application_id
                            }
                          />
                        </Box>
                      );
                    },
                  )}
                </Box>
              )}
            </Box>
          </Stack>
        </ContainerComponent>
      </Stack>

      {/* APPROVAL TIMELINE */}
      <DrawerComponent
        open={openTimelineModal}
        setOpen={setOpenTimelineModal}
        title={`Approval timeline for this Application`}
        description={"The list below shows the current status of the request."}
        content={
          <Stack mt={2}>
            {isLoading ? (
              <ThreeDotsLoader />
            ) : (
              <StepperComponent data={approvalTimeline} />
            )}
          </Stack>
        }
      />

      {/* LOADER */}
      <PageLoader isLoading={pageLoading} />
    </Fragment>
  );
};

AOPApproval.propTypes = {};

export default AOPApproval;
