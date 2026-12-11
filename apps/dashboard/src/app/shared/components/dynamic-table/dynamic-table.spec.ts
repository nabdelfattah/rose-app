import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideTranslateService } from "@ngx-translate/core";
import { DynamicTable } from "./dynamic-table";
import { SortEvent, TableAction, TableColumn } from "./dynamic-table.types";

interface TestRow {
  id: string;
  name: string;
  price: number;
  status: string;
  createdAt: string;
  image: string;
}

describe("DynamicTable", () => {
  let component: DynamicTable<TestRow>;
  let fixture: ComponentFixture<DynamicTable<TestRow>>;

  const mockColumns: TableColumn<TestRow>[] = [
    { field: "name", header: "Name", sortable: true, type: "text" },
    {
      field: "price",
      header: "Price",
      sortable: true,
      type: "currency",
      currencyCode: "USD",
    },
    {
      field: "status",
      header: "Status",
      type: "badge",
      badgeClass: (val) =>
        val === "active" ? "text-green-600" : "text-zinc-500",
    },
    { field: "createdAt", header: "Date", type: "date" },
    { field: "image", header: "Image", type: "image" },
  ];

  const mockData: TestRow[] = [
    {
      id: "1",
      name: "Rose Bouquet",
      price: 49.99,
      status: "active",
      createdAt: "2026-01-15T10:00:00Z",
      image: "https://example.com/rose.jpg",
    },
    {
      id: "2",
      name: "Tulip Vase",
      price: 29.5,
      status: "inactive",
      createdAt: "2026-02-10T12:00:00Z",
      image: "",
    },
    {
      id: "3",
      name: "Sunflower Basket",
      price: 35.0,
      status: "active",
      createdAt: "2026-03-01T08:00:00Z",
      image: "https://example.com/sunflower.jpg",
    },
  ];

  const mockActions: TableAction<TestRow>[] = [
    { id: "edit", label: "Edit" },
    { id: "delete", label: "Delete" },
    { id: "view", label: "View" },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicTable],
      providers: [provideTranslateService()],
    }).compileComponents();

    fixture = TestBed.createComponent(DynamicTable<TestRow>);
    component = fixture.componentInstance;

    fixture.componentRef.setInput("columns", mockColumns);
    fixture.componentRef.setInput("data", mockData);
    fixture.componentRef.setInput("totalRecords", mockData.length);
    fixture.componentRef.setInput("page", 1);
    fixture.componentRef.setInput("pageSize", 10);
    fixture.componentRef.setInput("actions", mockActions);

    fixture.detectChanges();
  });

  it("should create the dynamic table component", () => {
    expect(component).toBeTruthy();
  });

  // 1. Column and Data Rendering
  it("should render configured table headers", () => {
    const headers = fixture.nativeElement.querySelectorAll("th");
    // 5 data columns + 1 actions column = 6
    expect(headers.length).toBe(6);
    expect(headers[0].textContent).toContain("Name");
    expect(headers[1].textContent).toContain("Price");
    expect(headers[2].textContent).toContain("Status");
  });

  it("should render the correct number of data rows", () => {
    const rows = fixture.nativeElement.querySelectorAll("tbody tr");
    expect(rows.length).toBe(3);
    expect(rows[0].textContent).toContain("Rose Bouquet");
    expect(rows[1].textContent).toContain("Tulip Vase");
  });

  // 2. Loading State
  it("should render skeleton rows when loading is true", () => {
    fixture.componentRef.setInput("loading", true);
    fixture.componentRef.setInput("skeletonRowsCount", 4);
    fixture.detectChanges();

    const skeletonRows = fixture.nativeElement.querySelectorAll(
      "tbody tr.animate-pulse",
    );
    expect(skeletonRows.length).toBe(4);
  });

  // 3. Empty State
  it("should display empty state when data is empty and not loading", () => {
    fixture.componentRef.setInput("data", []);
    fixture.componentRef.setInput("totalRecords", 0);
    fixture.detectChanges();

    const emptyCell = fixture.nativeElement.querySelector("tbody td");
    expect(emptyCell).toBeTruthy();
    expect(emptyCell.getAttribute("colspan")).toBe("6");
  });

  // 4. Sorting
  it("should emit sortChange event when a sortable column header is clicked", () => {
    let emittedSort: SortEvent | undefined;
    component.sortChange.subscribe((event) => {
      emittedSort = event;
    });

    const sortButton = fixture.nativeElement.querySelector("th button");
    expect(sortButton).toBeTruthy();
    sortButton.click();

    expect(emittedSort).toEqual({ field: "name", order: "asc" });

    // Click again for descending
    sortButton.click();
    expect(emittedSort).toEqual({ field: "name", order: "desc" });
  });

  it("should sort data client-side when serverSide is false", () => {
    component.onSort(mockColumns[0]); // name asc
    fixture.detectChanges();

    const processed = component.processedData();
    expect(processed[0].name).toBe("Rose Bouquet");
    expect(processed[1].name).toBe("Sunflower Basket");
    expect(processed[2].name).toBe("Tulip Vase");

    component.onSort(mockColumns[0]); // name desc
    fixture.detectChanges();

    const processedDesc = component.processedData();
    expect(processedDesc[0].name).toBe("Tulip Vase");
    expect(processedDesc[2].name).toBe("Rose Bouquet");
  });

  // 5. Pagination
  it("should emit pageChange when onPageChange is called", () => {
    let emittedPage: number | undefined;
    component.pageChange.subscribe((page) => {
      emittedPage = page;
    });

    component.onPageChange(2);
    expect(emittedPage).toBe(2);
  });

  it("should compute effective total pages accurately", () => {
    fixture.componentRef.setInput("totalRecords", 45);
    fixture.componentRef.setInput("pageSize", 10);
    fixture.detectChanges();

    expect(component.effectiveTotalPages()).toBe(5);
  });

  // 6. Search
  it("should emit searchChange with debounce when user types in search input", () => {
    vi.useFakeTimers();
    let emittedQuery: string | undefined;
    component.searchChange.subscribe((q) => {
      emittedQuery = q;
    });

    component.onSearchInput("Tulip");
    vi.advanceTimersByTime(100);
    expect(emittedQuery).toBeUndefined(); // debounce not passed

    vi.advanceTimersByTime(250); // total 350ms > default 300ms
    expect(emittedQuery).toBe("Tulip");
    vi.useRealTimers();
  });

  it("should filter data client-side when search is applied and serverSide is false", () => {
    component.onSearchInput("Sunflower");
    fixture.detectChanges();

    const processed = component.processedData();
    expect(processed.length).toBe(1);
    expect(processed[0].name).toBe("Sunflower Basket");
  });

  // 7. Actions (one ⋮ trigger per row opening a shared popover menu)
  const triggers = (): HTMLButtonElement[] =>
    Array.from(
      fixture.nativeElement.querySelectorAll("tbody tr button[aria-haspopup='menu']"),
    );

  // The popover is appended to <body>, so menu items are looked up in the document
  const openMenu = async (rowIndex = 0) => {
    triggers()[rowIndex].click();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const menuItem = (label: string) =>
    Array.from(document.body.querySelectorAll<HTMLButtonElement>("[role='menuitem']")).find(
      (item) => item.textContent?.includes(label),
    );

  it("should render one actions trigger per row instead of inline buttons", () => {
    expect(triggers().length).toBe(mockData.length);
    expect(
      fixture.nativeElement.querySelector("tbody tr button[aria-label='Edit']"),
    ).toBeNull();
  });

  it("should pin the actions column to the end edge", () => {
    const headers = fixture.nativeElement.querySelectorAll("th");
    const actionsHeader = headers[headers.length - 1] as HTMLElement;
    const actionsCell = triggers()[0].closest("td") as HTMLElement;

    expect(actionsHeader.classList).toContain("sticky");
    expect(actionsHeader.classList).toContain("end-0");
    expect(actionsCell.classList).toContain("sticky");
    expect(actionsCell.classList).toContain("end-0");
  });

  it("should open the menu with the row's actions", async () => {
    await openMenu(1);

    expect(component.activeRow()).toEqual(mockData[1]);
    expect(menuItem("Edit")).toBeTruthy();
    expect(menuItem("Delete")).toBeTruthy();
    expect(menuItem("View")).toBeTruthy();
  });

  it("should emit edit and actionClick when edit action is triggered", async () => {
    let emittedAction: { action: string; row: TestRow } | undefined;
    let emittedEditRow: TestRow | undefined;

    component.actionClick.subscribe((event) => {
      emittedAction = event;
    });
    component.edit.subscribe((row) => {
      emittedEditRow = row;
    });

    await openMenu();
    menuItem("Edit")!.click();

    expect(emittedAction).toEqual({ action: "edit", row: mockData[0] });
    expect(emittedEditRow).toEqual(mockData[0]);
  });

  it("should emit delete when delete action is triggered", async () => {
    let emittedDeleteRow: TestRow | undefined;
    component.delete.subscribe((row) => {
      emittedDeleteRow = row;
    });

    await openMenu();
    menuItem("Delete")!.click();

    expect(emittedDeleteRow).toEqual(mockData[0]);
  });

  it("should only list actions visible for the row and hide the trigger when none are", async () => {
    fixture.componentRef.setInput("actions", [
      { id: "edit", label: "Edit", visible: (row: TestRow) => row.status === "active" },
    ]);
    fixture.detectChanges();

    // Row 2 is inactive, so it has no actions and no trigger
    expect(triggers().length).toBe(2);
    expect(component.getVisibleActions(mockData[1])).toEqual([]);

    await openMenu(0);
    expect(menuItem("Edit")).toBeTruthy();
    expect(menuItem("Delete")).toBeUndefined();
  });

  it("should not run a disabled action", async () => {
    let emitted = false;
    component.actionClick.subscribe(() => (emitted = true));
    fixture.componentRef.setInput("actions", [
      { id: "delete", label: "Delete", disabled: () => true },
    ]);
    fixture.detectChanges();

    await openMenu();
    component.onMenuActionClick(component.activeRowActions()[0], new MouseEvent("click"));

    expect(emitted).toBe(false);
  });

  it("should support custom actions such as restore or refund without modifying core", async () => {
    let emittedCustomAction: { action: string; row: TestRow } | undefined;
    component.actionClick.subscribe((event) => {
      emittedCustomAction = event;
    });

    const customActions: TableAction<TestRow>[] = [
      { id: "restore", label: "Restore", icon: "rotate-ccw" },
      { id: "refund", label: "Refund" },
    ];
    fixture.componentRef.setInput("actions", customActions);
    fixture.detectChanges();

    await openMenu();
    menuItem("Restore")!.click();
    expect(emittedCustomAction).toEqual({ action: "restore", row: mockData[0] });

    await openMenu();
    menuItem("Refund")!.click();
    expect(emittedCustomAction).toEqual({ action: "refund", row: mockData[0] });
  });

  // 8. Row click
  it("should emit rowClick when a row is clicked", () => {
    let clickedRow: TestRow | undefined;
    component.rowClick.subscribe((row) => {
      clickedRow = row;
    });

    const firstRow = fixture.nativeElement.querySelector("tbody tr");
    firstRow.click();

    expect(clickedRow).toEqual(mockData[0]);
  });

  // 9. Nested fields
  it("should retrieve nested field values safely", () => {
    const complexRow = {
      id: "1",
      category: {
        title: "Spring Flowers",
      },
    };

    const val = component.getFieldValue(
      complexRow as unknown as TestRow,
      "category.title",
    );
    expect(val).toBe("Spring Flowers");

    const nonExistent = component.getFieldValue(
      complexRow as unknown as TestRow,
      "category.nonExistent.field",
    );
    expect(nonExistent).toBeNull();
  });
});
