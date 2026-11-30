const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*$/;

const isStatic = (node) => {
  switch (node?.type) {
    case "Literal":
      return true;
    case "Identifier":
      return CONSTANT_NAME.test(node.name);
    case "TemplateLiteral":
      return node.expressions.every(isStatic);
    case "ArrayExpression":
      return node.elements.every(isStatic);
    case "ObjectExpression":
      return node.properties.every((property) => property.type === "Property" && isStatic(property.value));
    case "UnaryExpression":
      return isStatic(node.argument);
    case "BinaryExpression":
      return isStatic(node.left) && isStatic(node.right);
    case "TSAsExpression":
    case "TSSatisfiesExpression":
      return isStatic(node.expression);
    default:
      return false;
  }
};

const constantsHome = {
  meta: {
    type: "problem",
    messages: { move: "Move constant `{{name}}` to src/constants.ts and import it from $constants." },
  },
  create(context) {
    if (context.filename.endsWith("/src/constants.ts")) return {};
    const report = (node, name) => context.report({ node, messageId: "move", data: { name } });
    return {
      "Program > VariableDeclaration, Program > ExportNamedDeclaration > VariableDeclaration"(node) {
        if (node.kind !== "const") return;
        for (const declarator of node.declarations) {
          if (isStatic(declarator.init)) report(declarator, declarator.id.name);
        }
      },
      PropertyDefinition(node) {
        if (node.static && isStatic(node.value)) report(node, node.key.name);
      },
    };
  },
};

const typesHome = {
  meta: {
    type: "problem",
    messages: { move: "Declare type `{{name}}` in src/types and import it from $types." },
  },
  create(context) {
    if (context.filename.includes("/src/types/")) return {};
    const report = (node) => context.report({ node, messageId: "move", data: { name: node.id.name } });
    return { TSTypeAliasDeclaration: report, TSInterfaceDeclaration: report };
  },
};

export default {
  meta: { name: "local" },
  rules: { "constants-home": constantsHome, "types-home": typesHome },
};
