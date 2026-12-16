package com.lms.location;

import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Lists active venues so the trainer's course form can offer them for offline courses. */
@RestController
@RequestMapping("/api/trainer/locations")
public class LocationController {
    private final LocationRepository locations;

    public LocationController(LocationRepository locations) {
        this.locations = locations;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<LocationResponse> list() {
        return locations.findByActiveTrueOrderByCityNameAscNameAsc().stream()
                .map(l -> new LocationResponse(l.getId(), l.getName(), l.getAddress(), l.getCityName()))
                .toList();
    }

    public record LocationResponse(Long id, String name, String address, String city) {
    }
}
