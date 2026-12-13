import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import FormatePrice from "@/helper/FormatPrice";

const styles = StyleSheet.create({
  page: {
    padding: 20,
  },
  billContainer: {
    width: "100%",
    margin: "auto",
    display: "flex",
    flexDirection: "column",
    padding: "10px 0",
  },
  table: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  tHead: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 10,
    borderBottom: "1px solid black",
    padding: "7px 0",
  },
  tBody: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  tR: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 9,
    borderBottom: "1px solid #ccc",
    padding: "7px 0",
  },
  tH: {
    flex: 1,
    textAlign: "center",
    fontWeight: "bold",
    justifyContent: "center",
    alignItems: "center",
  },
  tD: {
    flex: 1,
    textAlign: "center",
  },
});

const keepWordWhole = (word) => [word];

const headerLines = (label) => String(label).split("\n");

const columnFlex = (head) => head.flex ?? 1;

const ExportPDF = ({ exportData = [], headers = [], title, orientation = "portrait" }) => {
  return (
    <Document>
      <Page size="A4" orientation={orientation} style={styles.page} wrap>
        <View style={styles.billContainer}>
          {/* Title */}
          <Text
            style={{
              textAlign: "center",
              marginBottom: "20px",
              fontWeight: "bold",
              fontSize: "22px",
            }}
          >
            {title}
          </Text>

          {/* Table */}
          <View style={styles.table}>
            {/* Table Header */}
            <View style={styles.tHead}>
              {headers.map((head) => (
                <View key={head.key} style={[styles.tH, { flex: columnFlex(head) }]}>
                  {headerLines(head.label).map((line, lineIndex) => (
                    <Text
                      key={lineIndex}
                      style={{ textAlign: "center", fontWeight: "bold", fontSize: 10 }}
                      hyphenationCallback={keepWordWhole}
                    >
                      {line}
                    </Text>
                  ))}
                </View>
              ))}
            </View>

            {/* Table Body */}
            <View style={styles.tBody}>
              {exportData.map((data, index) => (
                <View style={styles.tR} key={index}>
                  {headers.map((head) => (
                    <Text
                      key={`${index}-${head.key}`}
                      style={[styles.tD, { flex: columnFlex(head) }]}
                      hyphenationCallback={keepWordWhole}
                    >
                      {head.price ? <FormatePrice price={data[head.key]} showRupee={false} /> : data[head.key] ?? "-"}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
};

export default ExportPDF;
