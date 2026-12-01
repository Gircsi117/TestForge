// Az oldal betöltése közben (a route loader futása alatt) látható helykitöltő
const PageLoader = () => {
  return (
    <main className="page" aria-busy="true">
      Betöltés...
    </main>
  );
};

export default PageLoader;
