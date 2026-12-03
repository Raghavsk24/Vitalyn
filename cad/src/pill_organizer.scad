// Vitalyn pill organizer with logo and phone stand. One printed piece, four colors.
// All dimensions in mm. Prototype only; not food-safe or medical grade.

/* [Output] */
part = "all";           // [all, blue, green, white, navy, fit_test, phone_test]

/* [Compartment] */
cell_w = 22;            // inside width (left to right)
cell_d = 25;            // inside depth (front to back)
cell_h = 18;            // inside height
scoop_r = 8;            // curved floor radius, front and back
wall = 1.6;             // 4 lines with a 0.4 mm nozzle
floor_t = 1.6;

/* [Phone stand] */
phone_t = 18;           // slot width: iPhone 12 (7.4 mm) in a thick case, up to 17 mm total
lean = 20;              // degrees back from vertical
slot_z = 14.5;          // height of the front edge of the slot floor
lip_gap = 2;            // material between day labels and slot
rest_len = 75;          // backrest length along the phone
rest_t = 8;
rest_w = 100;
cable_w = 14;           // charging cable opening
cable_h = 9;

/* [Labels] */
apron = 20;             // front ledge for the logo
day_strip = 9;          // label ledge behind the compartments
time_strip = 13;        // label ledge on the left
text_size = 5;
inlay = 0.8;            // depth of flush color inlays
text_h = 0.8;           // raised detail height
font = "Arial:style=Bold";
day_names = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
time_names = ["PM", "AM"];   // front row, back row
logo_w = 80;
logo_src = [139, 30.8];      // size of the logo SVG files

/* [Colors from the poster] */
blue = "#A7CDEF";
green = "#6EC293";
white = "#FFFFFF";
navy = "#282938";

corner_r = 3;
$fn = 48;

test = part == "fit_test";
days = test ? 1 : len(day_names);
rows = len(time_names);

grid_w = days * cell_w + (days + 1) * wall;
grid_d = rows * cell_d + (rows + 1) * wall;
total_w = time_strip + grid_w;
front = test ? 0 : apron;
tray_back = front + grid_d + day_strip;
total_h = floor_t + cell_h;

// Phone stand profile, as [y, z] points. u runs up the phone, n points behind it.
u = [sin(lean), cos(lean)];
n = [cos(lean), -sin(lean)];
p0 = [tray_back + lip_gap, slot_z];
p1 = p0 + phone_t * n;
rest_top = p1 + rest_len * u;
rest_back = rest_top + rest_t * n;
stand_end = rest_back[0] + 8;
total_d = test ? tray_back : stand_end;

function cell_x(i) = time_strip + wall + i * (cell_w + wall);
function cell_y(j) = front + wall + j * (cell_d + wall);

module rounded_rect(w, d, r) {
    hull() for (x = [r, w - r], y = [r, d - r]) translate([x, y]) circle(r = r);
}

// Extrude a [y, z] profile along x.
module side(x, w) {
    translate([x, 0, 0]) rotate([90, 0, 90]) linear_extrude(w) children();
}

// Straight sides, flat middle floor, curved front and back so pills slide up.
module cavity() {
    hull() {
        for (y = [scoop_r, cell_d - scoop_r])
            translate([0, y, scoop_r]) rotate([0, 90, 0]) cylinder(r = scoop_r, h = cell_w);
        translate([0, 0, scoop_r]) cube([cell_w, cell_d, cell_h - scoop_r + 1]);
    }
}

module slot_cut() {
    side(-1, total_w + 2) polygon([p0, p1, p1 + 150 * u, p0 + 150 * u]);
}

module stand() {
    // Backrest, narrower than the tray to save material.
    difference() {
        side((total_w - rest_w) / 2, rest_w)
            polygon([[p1[0], 0], p1, rest_top, rest_back, [stand_end, 0]]);
        slot_cut();
    }
}

module shell() {
    difference() {
        union() {
            linear_extrude(total_h) rounded_rect(total_w, test ? tray_back : stand_end, corner_r);
            if (!test) stand();
        }
        if (!test) {
            slot_cut();
            // Cable: drop through the slot floor, then run out the back underneath.
            translate([(total_w - cable_w) / 2, p0[0], -1]) cube([cable_w, phone_t, total_h + 1]);
            translate([(total_w - cable_w) / 2, p0[0], -1]) cube([cable_w, stand_end, cable_h + 1]);
        }
        for (i = [0 : days - 1], j = [0 : rows - 1])
            translate([cell_x(i), cell_y(j), floor_t]) cavity();
    }
}

// 2D layouts
module pill(w, h) { translate([-w / 2, -h / 2]) rounded_rect(w, h, h / 2 - 0.01); }

module day_pos(i) { translate([cell_x(i) + cell_w / 2, front + grid_d + day_strip / 2]) children(); }
module time_pos(j) { translate([(time_strip + wall) / 2, cell_y(j) + cell_d / 2]) children(); }

module pills() {
    for (i = [0 : days - 1]) day_pos(i) pill(20, 8);
    for (j = [0 : rows - 1]) time_pos(j) pill(12, 9);
}

module labels() {
    for (i = [0 : days - 1]) day_pos(i)
        text(day_names[i], size = text_size, font = font, halign = "center", valign = "center");
    for (j = [0 : rows - 1]) time_pos(j)
        text(time_names[j], size = 4.5, font = font, halign = "center", valign = "center");
}

module logo_pos() {
    s = logo_w / logo_src[0];
    translate([(total_w - logo_w) / 2, (apron + wall - logo_src[1] * s) / 2]) scale(s) children();
}

module nameplate() {
    if (!test) translate([(total_w - logo_w - 12) / 2, 1.2]) rounded_rect(logo_w + 12, apron - 0.8, 5);
}

// Solids per color. They touch but do not overlap.
module inlay_at() { translate([0, 0, total_h - inlay]) linear_extrude(inlay) children(); }
module raised() { translate([0, 0, total_h]) linear_extrude(text_h) children(); }

module blue_part() {
    difference() {
        shell();
        translate([0, 0, total_h - inlay]) linear_extrude(inlay + 0.01) { pills(); nameplate(); }
    }
}
module green_part() {
    inlay_at() pills();
    if (!test) raised() logo_pos() import("../assets/logo_plus.svg");
}
module white_part() { if (!test) inlay_at() nameplate(); }
module navy_part() {
    raised() labels();
    if (!test) raised() logo_pos() import("../assets/logo_word.svg");
}

if (part == "blue") blue_part();
else if (part == "green") green_part();
else if (part == "white") white_part();
else if (part == "navy") navy_part();
else if (part == "phone_test")   // 20 mm slice of the stand to try your phone
    intersection() {
        shell();
        translate([(total_w - rest_w) / 2 + 5, tray_back - 4, -1]) cube([20, 100, 120]);
    }
else {
    color(blue) blue_part();
    color(green) green_part();
    color(white) white_part();
    color(navy) navy_part();
}

echo(size_mm = [total_w, total_d, test ? total_h + text_h : rest_back[1] + rest_t * sin(lean)]);
