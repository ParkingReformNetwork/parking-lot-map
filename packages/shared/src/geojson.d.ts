// Only the city boundaries are imported this way. The parking lots use `import.meta.glob()`, which is given their type.
declare module "*.geojson" {
  const boundaries: import("./js/model/types").CityBoundaries;
  export default boundaries;
}
