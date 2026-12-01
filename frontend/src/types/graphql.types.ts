export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  /** A date-time string at UTC, such as 2007-12-03T10:15:30Z, compliant with the `date-time` format outlined in section 5.6 of the RFC 3339 profile of the ISO 8601 standard for representation of dates and times using the Gregorian calendar. */
  DateTime: { input: string; output: string };
  /** The `JSON` scalar type represents JSON values as specified by [ECMA-404](http://www.ecma-international.org/publications/files/ECMA-ST/ECMA-404.pdf). */
  JSON: { input: unknown; output: unknown };
  /** A field whose value is a generic Universally Unique Identifier: https://en.wikipedia.org/wiki/Universally_unique_identifier. */
  UUID: { input: string; output: string };
  /** Represents NULL values */
  Void: { input: null; output: null };
};

export type About = {
  __typename?: "About";
  creator: AboutCreator;
  description: Scalars["String"]["output"];
  name: Scalars["String"]["output"];
};

export type AboutCreator = {
  __typename?: "AboutCreator";
  github: Scalars["String"]["output"];
  name: Scalars["String"]["output"];
};

/** Feladatok csoportja. A felhasználó a saját és a vele megosztott kategóriákat látja. */
export type Category = {
  __typename?: "Category";
  canEdit: Scalars["Boolean"]["output"];
  createdAt: Scalars["DateTime"]["output"];
  createdBy: Scalars["UUID"]["output"];
  creator: PublicUser;
  description?: Maybe<Scalars["String"]["output"]>;
  id: Scalars["UUID"]["output"];
  isOwner: Scalars["Boolean"]["output"];
  name: Scalars["String"]["output"];
  /** Megosztási kód: csak a tulajdonos látja */
  shareCode?: Maybe<Scalars["String"]["output"]>;
  tasks: TaskList;
  updatedAt: Scalars["DateTime"]["output"];
};

/** Feladatok csoportja. A felhasználó a saját és a vele megosztott kategóriákat látja. */
export type CategoryTasksArgs = {
  limit?: InputMaybe<Scalars["Int"]["input"]>;
  offset?: InputMaybe<Scalars["Int"]["input"]>;
};

export type CategoryCreateInput = {
  description?: InputMaybe<Scalars["String"]["input"]>;
  name: Scalars["String"]["input"];
};

export type CategoryList = {
  __typename?: "CategoryList";
  items: Array<Category>;
  totalCount: Scalars["Int"]["output"];
};

export type CategoryMutation = {
  __typename?: "CategoryMutation";
  create: Category;
  /** Csak a tulajdonos törölheti */
  delete: Category;
  update: Category;
};

export type CategoryMutationCreateArgs = {
  input: CategoryCreateInput;
};

export type CategoryMutationDeleteArgs = {
  id: Scalars["UUID"]["input"];
};

export type CategoryMutationUpdateArgs = {
  id: Scalars["UUID"]["input"];
  input: CategoryUpdateInput;
};

export type CategoryQuery = {
  __typename?: "CategoryQuery";
  all: CategoryList;
  one: Category;
};

export type CategoryQueryAllArgs = {
  limit?: InputMaybe<Scalars["Int"]["input"]>;
  offset?: InputMaybe<Scalars["Int"]["input"]>;
  ownership?: InputMaybe<Ownership>;
};

export type CategoryQueryOneArgs = {
  id: Scalars["UUID"]["input"];
};

export type CategoryUpdateInput = {
  description?: InputMaybe<Scalars["String"]["input"]>;
  name?: InputMaybe<Scalars["String"]["input"]>;
};

export type Health = {
  __typename?: "Health";
  environment: Scalars["String"]["output"];
  timestamp: Scalars["String"]["output"];
  uptime: Uptime;
};

export type HealthQuery = {
  __typename?: "HealthQuery";
  about: About;
  uptime: Health;
};

/** Egy kitöltött teszt eredménye */
export type History = {
  __typename?: "History";
  createdAt: Scalars["DateTime"]["output"];
  id: Scalars["UUID"]["output"];
  maxScore: Scalars["Int"]["output"];
  score: Scalars["Int"]["output"];
  /** A teszt (null, ha törölték, vagy a felhasználó már nem fér hozzá) */
  test?: Maybe<Test>;
  /** A teszt azonosítója (null, ha a tesztet azóta törölték) */
  testId?: Maybe<Scalars["UUID"]["output"]>;
  testName: Scalars["String"]["output"];
  /** A kitöltés ideje másodpercben */
  timeTaken: Scalars["Int"]["output"];
  updatedAt: Scalars["DateTime"]["output"];
  userId: Scalars["UUID"]["output"];
};

export type HistoryCreateInput = {
  maxScore: Scalars["Int"]["input"];
  score: Scalars["Int"]["input"];
  testId?: InputMaybe<Scalars["UUID"]["input"]>;
  testName: Scalars["String"]["input"];
  timeTaken: Scalars["Int"]["input"];
};

export type HistoryList = {
  __typename?: "HistoryList";
  items: Array<History>;
  totalCount: Scalars["Int"]["output"];
};

export type HistoryMutation = {
  __typename?: "HistoryMutation";
  create: History;
};

export type HistoryMutationCreateArgs = {
  input: HistoryCreateInput;
};

export type HistoryQuery = {
  __typename?: "HistoryQuery";
  /** A bejelentkezett felhasználó eredményei, a legújabbal kezdve */
  all: HistoryList;
};

export type HistoryQueryAllArgs = {
  limit?: InputMaybe<Scalars["Int"]["input"]>;
  offset?: InputMaybe<Scalars["Int"]["input"]>;
};

export type Mutation = {
  __typename?: "Mutation";
  category?: Maybe<CategoryMutation>;
  history?: Maybe<HistoryMutation>;
  share?: Maybe<ShareMutation>;
  task?: Maybe<TaskMutation>;
  test?: Maybe<TestMutation>;
};

/** A kategóriák / tesztek listázása: ALL = a sajátok és a megosztottak, OWN = csak a sajátok, SHARED = csak a megosztottak */
export type Ownership = "ALL" | "OWN" | "SHARED";

/** Egy felhasználó nyilvános adatai (pl. egy kategória létrehozója) */
export type PublicUser = {
  __typename?: "PublicUser";
  id: Scalars["UUID"]["output"];
  name: Scalars["String"]["output"];
};

export type Query = {
  __typename?: "Query";
  category?: Maybe<CategoryQuery>;
  health?: Maybe<HealthQuery>;
  history?: Maybe<HistoryQuery>;
  share?: Maybe<ShareQuery>;
  task?: Maybe<TaskQuery>;
  test?: Maybe<TestQuery>;
};

/** A beváltott megosztási kód eredménye */
export type ShareAcceptResult = {
  __typename?: "ShareAcceptResult";
  id: Scalars["UUID"]["output"];
  message: Scalars["String"]["output"];
  type: ShareType;
};

/** Egy kategória / teszt megosztásának adatai (csak a tulajdonos láthatja) */
export type ShareInfo = {
  __typename?: "ShareInfo";
  code?: Maybe<Scalars["String"]["output"]>;
  users: Array<SharedUser>;
};

export type ShareMutation = {
  __typename?: "ShareMutation";
  /** Megosztási kód beváltása (kategóriához vagy teszthez ad hozzáférést) */
  accept: ShareAcceptResult;
  /** Új megosztási kód a kategóriához (a régi érvénytelenné válik) */
  createCategoryCode: ShareInfo;
  /** Új megosztási kód a teszthez (a régi érvénytelenné válik) */
  createTestCode: ShareInfo;
  deleteCategoryAccess: ShareInfo;
  deleteCategoryCode: ShareInfo;
  deleteTestAccess: ShareInfo;
  deleteTestCode: ShareInfo;
  updateCategoryAccess: ShareInfo;
  updateTestAccess: ShareInfo;
};

export type ShareMutationAcceptArgs = {
  code: Scalars["String"]["input"];
};

export type ShareMutationCreateCategoryCodeArgs = {
  id: Scalars["UUID"]["input"];
};

export type ShareMutationCreateTestCodeArgs = {
  id: Scalars["UUID"]["input"];
};

export type ShareMutationDeleteCategoryAccessArgs = {
  id: Scalars["UUID"]["input"];
  userId: Scalars["UUID"]["input"];
};

export type ShareMutationDeleteCategoryCodeArgs = {
  id: Scalars["UUID"]["input"];
};

export type ShareMutationDeleteTestAccessArgs = {
  id: Scalars["UUID"]["input"];
  userId: Scalars["UUID"]["input"];
};

export type ShareMutationDeleteTestCodeArgs = {
  id: Scalars["UUID"]["input"];
};

export type ShareMutationUpdateCategoryAccessArgs = {
  canEdit: Scalars["Boolean"]["input"];
  id: Scalars["UUID"]["input"];
  userId: Scalars["UUID"]["input"];
};

export type ShareMutationUpdateTestAccessArgs = {
  canEdit: Scalars["Boolean"]["input"];
  id: Scalars["UUID"]["input"];
  userId: Scalars["UUID"]["input"];
};

export type ShareQuery = {
  __typename?: "ShareQuery";
  category: ShareInfo;
  test: ShareInfo;
};

export type ShareQueryCategoryArgs = {
  id: Scalars["UUID"]["input"];
};

export type ShareQueryTestArgs = {
  id: Scalars["UUID"]["input"];
};

export type ShareType = "CATEGORY" | "TEST";

/** Egy felhasználó, akivel a kategória / teszt meg van osztva */
export type SharedUser = {
  __typename?: "SharedUser";
  canEdit: Scalars["Boolean"]["output"];
  name: Scalars["String"]["output"];
  userId: Scalars["UUID"]["output"];
};

/**
 * Egy feladat. Az options szerkezete a típustól függ:
 * SINGLE_PICK / MULTI_PICK: [{ text, isCorrect }], SORTING: [{ text, index }],
 * MATCHING: { groups: [String], items: [{ text, group }] }, ESSAY: { content }
 */
export type Task = {
  __typename?: "Task";
  categoryId: Scalars["UUID"]["output"];
  createdAt: Scalars["DateTime"]["output"];
  createdBy: Scalars["UUID"]["output"];
  description: Scalars["String"]["output"];
  id: Scalars["UUID"]["output"];
  options?: Maybe<Scalars["JSON"]["output"]>;
  type: TaskType;
  updatedAt: Scalars["DateTime"]["output"];
};

export type TaskCreateInput = {
  categoryId: Scalars["UUID"]["input"];
  description: Scalars["String"]["input"];
  options?: InputMaybe<Scalars["JSON"]["input"]>;
  type: TaskType;
};

export type TaskList = {
  __typename?: "TaskList";
  items: Array<Task>;
  totalCount: Scalars["Int"]["output"];
};

export type TaskMutation = {
  __typename?: "TaskMutation";
  create: Task;
  delete: Task;
  update: Task;
};

export type TaskMutationCreateArgs = {
  input: TaskCreateInput;
};

export type TaskMutationDeleteArgs = {
  id: Scalars["UUID"]["input"];
};

export type TaskMutationUpdateArgs = {
  id: Scalars["UUID"]["input"];
  input: TaskUpdateInput;
};

export type TaskQuery = {
  __typename?: "TaskQuery";
  /** Egy kategória feladatai */
  all: TaskList;
  one: Task;
};

export type TaskQueryAllArgs = {
  categoryId: Scalars["UUID"]["input"];
  limit?: InputMaybe<Scalars["Int"]["input"]>;
  offset?: InputMaybe<Scalars["Int"]["input"]>;
};

export type TaskQueryOneArgs = {
  id: Scalars["UUID"]["input"];
};

export type TaskType = "ESSAY" | "MATCHING" | "MULTI_PICK" | "SINGLE_PICK" | "SORTING";

export type TaskUpdateInput = {
  description?: InputMaybe<Scalars["String"]["input"]>;
  options?: InputMaybe<Scalars["JSON"]["input"]>;
  type?: InputMaybe<TaskType>;
};

/** Egy kategória feladataiból összeállított teszt. A felhasználó a saját és a vele megosztott teszteket látja. */
export type Test = {
  __typename?: "Test";
  /** Visszaléphet-e a korábbi feladatokra */
  allowBack: Scalars["Boolean"]["output"];
  canEdit: Scalars["Boolean"]["output"];
  category: TestCategory;
  categoryId: Scalars["UUID"]["output"];
  createdAt: Scalars["DateTime"]["output"];
  createdBy: Scalars["UUID"]["output"];
  creator: PublicUser;
  id: Scalars["UUID"]["output"];
  isOwner: Scalars["Boolean"]["output"];
  name: Scalars["String"]["output"];
  /** A gyakorláskor kapott feladatok száma (0: a kategória összes feladata) */
  questionCount: Scalars["Int"]["output"];
  /** Megosztási kód: csak a tulajdonos látja */
  shareCode?: Maybe<Scalars["String"]["output"]>;
  /** A teszthez rögzített feladatok */
  tasks: Array<Task>;
  /** Időkorlát (0: nincs) */
  time: Scalars["Int"]["output"];
  updatedAt: Scalars["DateTime"]["output"];
};

/** A teszt kategóriájának alapadatai */
export type TestCategory = {
  __typename?: "TestCategory";
  id: Scalars["UUID"]["output"];
  name: Scalars["String"]["output"];
};

export type TestCreateInput = {
  allowBack?: InputMaybe<Scalars["Boolean"]["input"]>;
  categoryId: Scalars["UUID"]["input"];
  name: Scalars["String"]["input"];
  questionCount?: InputMaybe<Scalars["Int"]["input"]>;
  /** A rögzített feladatok (csak a kategória feladatai kerülnek be) */
  taskIds?: InputMaybe<Array<Scalars["UUID"]["input"]>>;
  time?: InputMaybe<Scalars["Int"]["input"]>;
};

export type TestList = {
  __typename?: "TestList";
  items: Array<Test>;
  totalCount: Scalars["Int"]["output"];
};

export type TestMutation = {
  __typename?: "TestMutation";
  create: Test;
  /** Csak a tulajdonos törölheti */
  delete: Test;
  update: Test;
};

export type TestMutationCreateArgs = {
  input: TestCreateInput;
};

export type TestMutationDeleteArgs = {
  id: Scalars["UUID"]["input"];
};

export type TestMutationUpdateArgs = {
  id: Scalars["UUID"]["input"];
  input: TestUpdateInput;
};

export type TestQuery = {
  __typename?: "TestQuery";
  all: TestList;
  one: Test;
  /** A gyakorlás feladatai: a rögzített feladatok kiegészítve a kategória véletlen feladataival, összekeverve */
  practice: Array<Task>;
};

export type TestQueryAllArgs = {
  limit?: InputMaybe<Scalars["Int"]["input"]>;
  offset?: InputMaybe<Scalars["Int"]["input"]>;
  ownership?: InputMaybe<Ownership>;
};

export type TestQueryOneArgs = {
  id: Scalars["UUID"]["input"];
};

export type TestQueryPracticeArgs = {
  id: Scalars["UUID"]["input"];
};

export type TestUpdateInput = {
  allowBack?: InputMaybe<Scalars["Boolean"]["input"]>;
  name?: InputMaybe<Scalars["String"]["input"]>;
  questionCount?: InputMaybe<Scalars["Int"]["input"]>;
  /** Megadása esetén a rögzített feladatok lecserélődnek */
  taskIds?: InputMaybe<Array<Scalars["UUID"]["input"]>>;
  time?: InputMaybe<Scalars["Int"]["input"]>;
};

export type Uptime = {
  __typename?: "Uptime";
  formatted: Scalars["String"]["output"];
  seconds: Scalars["Float"]["output"];
};
