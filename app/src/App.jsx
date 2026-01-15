import React, { useState, Fragment } from "react";
import data from "../../materials.json";

/**
 * Advanced flattener with special handling for:
 * - nested objects
 * - arrays of { key, values }
 * - other arrays shown as atomic values
 */
const flattenObject = (value, prefix = "", out = {}) => {
  // Primitive or null → leaf
  if (value === null || typeof value !== "object") {
    out[prefix] = value;
    return out;
  }

  // Arrays
  if (Array.isArray(value)) {
    // Special case: [{ key, values }]
    if (
      value.every(
        (v) => v && typeof v === "object" && "key" in v && "values" in v
      )
    ) {
      value.forEach((item) => {
        const base = prefix ? `${prefix}.${item.key}` : item.key;

        flattenObject(item.values, base, out);
      });
    } else {
      // Any other array → atomic
      out[prefix] = value;
    }
    return out;
  }

  // Plain object → recurse
  Object.entries(value).forEach(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k;
    flattenObject(v, path, out);
  });

  return out;
};

const se = (a, b) => {
  const aStr = JSON.stringify(a);
  const bStr = JSON.stringify(b);
  return aStr === bStr;
};

export default () => {
  const [a, setA] = useState("");
  const [b, setB] = useState("");

  const flatA = a && data[a] ? flattenObject(data[a]) : null;
  const flatB = b && data[b] ? flattenObject(data[b]) : null;

  const allKeys =
    flatA && flatB
      ? Array.from(new Set([...Object.keys(flatA), ...Object.keys(flatB)]))
      : [];

  return (
    <div>
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>
              <MatPicker value={a} onChange={(e) => setA(e.target.value)} />
            </th>
            <th>
              <MatPicker value={b} onChange={(e) => setB(e.target.value)} />
            </th>
          </tr>
        </thead>

        {flatA && flatB ? (
          <tbody>
            {allKeys.map((key) => (
              <tr key={key}>
                <td className="field">{key}</td>
                <td className={se(flatA[key], flatB[key]) ? "" : "not-equal"}>
                  <div>{JSON.stringify(flatA[key])}</div>
                </td>
                <td className={se(flatA[key], flatB[key]) ? "" : "not-equal"}>
                  <div>{JSON.stringify(flatB[key])}</div>
                </td>
              </tr>
            ))}
          </tbody>
        ) : (
          <tbody>
            <tr>
              <td colSpan={3}>Not found</td>
            </tr>
          </tbody>
        )}
      </table>
      <div>
        <i>The following fields are ignored as they never change</i>
        <ul>
          <li>algorithm_profiles</li>
          <li>metadata.base_material_identifier.layer_thickness_mm</li>
          <li>metadata.base_material_identifier.machine_type_id</li>
          <li>metadata.base_material_identifier.required_capabilities</li>
          <li>metadata.cardTags</li>
          <li>metadata.description</li>
          <li>metadata.requires_revalidation</li>
          <li>metadata.schema_version</li>
          <li>metadata.source</li>
          <li>metadata.version</li>
          <li>
            public_fields.categories.Core_Scene.layer_thickness.layer_thickness_mm
          </li>
          <li>public_fields.categories.Core_Scene.open_material_enabled</li>
          <li>
            public_fields.categories.Material_Fuse_Family_Print.precoat_thickness_mm
          </li>
        </ul>
      </div>
    </div>
  );
};

const MatPicker = ({ value, onChange }) => {
  return (
    <select value={value} onChange={onChange}>
      <option value="" disabled>
        Select…
      </option>
      {Object.keys(data)
        .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }))
        .map((key) => (
          <option key={key} value={key}>
            {key}
          </option>
        ))}
    </select>
  );
};
