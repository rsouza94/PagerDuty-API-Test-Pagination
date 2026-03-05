var data = {

	_randomString: function (length) {
		var chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
		var result = '';
		for (var c = 0; c < length; c++) {
			result += chars.charAt(Math.floor(Math.random() * chars.length));
		}
		return result;
	},

	_randomName: function (index) {
		var prefixes = [
			'Checkout', 'Payment', 'Auth', 'Billing', 'Shipping',
			'Inventory', 'Catalog', 'Search', 'Notify', 'Analytics',
			'Logging', 'Gateway', 'Cache', 'Session', 'Identity',
			'Order', 'Cart', 'Loyalty', 'Refund', 'Pricing'
		];
		var channels = [
			'Mobile', 'Web', 'API', 'Internal', 'Partner',
			'Enterprise', 'Consumer', 'Retail', 'Cloud', 'Edge'
		];
		var prefix = prefixes[index % prefixes.length];
		var channel = channels[Math.floor(index / prefixes.length) % channels.length];
		return prefix + ' ' + channel + ' ' + this._randomString(4) + '-' + index;
	},

	createDummyBusinessServices: function (count, teamId) {
		var me = 'createDummyBusinessServices';
		var rest = new x_pd_integration.PagerDuty_REST();
		var created = 0;
		var failed = 0;
		var lastName = '';

		for (var i = 0; i < count; i++) {
			var name = this._randomName(i);
			var description = this._randomDescription(i);

			var payload = {
				business_service: {
					name: name
				}
			};

			var feature = 'business_services';
			var response = rest.postREST(feature, payload );
			var status = response.getStatusCode();

			if (status === 200 || status === 201) {
				created++;
				lastName = name;
				gs.info('{0} [{1}/{2}] created: {3}', me, i + 1, count, name);
			} else {
				failed++;
				var errorBody = response.haveError()
					? rest.extractPagerDutyErrorResponse(response)
					: response.getBody();
				gs.error('{0} [{1}/{2}] FAILED ({3}): {4} — {5}', me, i + 1, count, status, name, errorBody);
			}
		}

		gs.info('{0} complete — created: {1}, failed: {2}, total requested: {3}', me, created, failed, count);
		gs.info('{0} last created service name: {1}', me, lastName);
		return lastName;
	},

	getPagerDutyBusinessServiceID: function (serviceName) {
		var me = 'getPagerDutyBusinessServiceID';
		if (gs.nil(serviceName)) {
			return 'NOT FOUND';
		}

		gs.debug('{0} for {1}', me, serviceName);

		var rest = new x_pd_integration.PagerDuty_REST();
		var limit = 10;
		var offset = 0;
		var more = true;

		while (more) {
			var feature = 'business_services?limit=' + limit + '&offset=' + offset;
			var response = rest.getREST(feature, {});
			var status = response.getStatusCode();
			var responseBody = response.haveError()
				? rest.extractPagerDutyErrorResponse(response)
				: response.getBody();

			gs.debug('{0} response (offset={1}): {2}:{3}', me, offset, status, responseBody);

			if (status !== 200) {
				this._setError(me, 'PagerDuty API returned status ' + status + ' while listing business services');
				return 'NOT FOUND';
			}

			var body = global.JSON.parse(response.getBody());

			for (var i = 0; i < body.business_services.length; i++) {
				gs.info("I => " + i);
				if (body.business_services[i].name === serviceName) {
					gs.debug('{0} found service ID {1} for name {2}', me, body.business_services[i].id, serviceName);
					return body.business_services[i].id;
				}
			}

			more = body.more === true;
			offset += limit;
		}

		this._setError(me, 'PagerDuty Business Service could not find service for name ' + serviceName);
		return 'NOT FOUND';
	},

	_setError: function (msg) {
		gs.addErrorMessage(msg);
	}
};

// --- TEST EXECUTION ---

// Step 1: Create 100 dummy business services with team P9YSO6D
//data.createDummyBusinessServices(100, 'P9YSO6D');

lastServiceName = "Pricing Partner wgdh-99";



// Step 2: Search for the LAST created service (guaranteed to be beyond page 1 with limit=10)
gs.info('=== PAGINATION TEST: searching for last created service: ' + lastServiceName + ' ===');
var foundId = data.getPagerDutyBusinessServiceID(lastServiceName);
gs.info('=== PAGINATION TEST result: ' + lastServiceName + ' => ' + foundId + ' ===');
