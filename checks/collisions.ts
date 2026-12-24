// Run the check for the same set and timeline used by Hook.
if (process.argv[2] === "bridge") require("./bridge");
else if (process.argv[2] === "v1") require("./tutorial");
else require("./opening");
export {};
